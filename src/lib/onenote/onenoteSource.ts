import { graphRequest, STATUS } from "@/lib/graphRequest"
import type { GraphFailure, GraphResult, MsalAccount, MsalInstance } from "@/lib/graphRequest"
import { createSessionCache } from "@/lib/sessionCache"
import type { PatchCommand } from "./onenoteEdit"
import { BIG_ACCOUNT_CODES, chainDetail, isBigAccount } from "./onenoteErrors"
import { mapSections, SECTION_QUERIES } from "./onenoteNewPage"
import type { OneNoteSection } from "./onenoteNewPage"
import { mapPages, PAGE_QUERIES } from "./onenotePages"
import type { OneNotePage } from "./onenotePages"
import { openRecentPages } from "./onenoteRecent"
import type { RecentSource } from "./onenoteRecent"
import { NOTES_SCOPES } from "./onenoteScopes"
import { flattenOneNoteHtml } from "./onenoteHtml"
import { imageRefs, isGraphResource, sniffImageType, swapImages } from "./onenoteImages"
import type { ImageRef } from "./onenoteImages"

export { NOTES_SCOPES }

const ALL_PAGES_TIMEOUT_MS = 30_000
const HEDGE_MS = 2_500

type Status = (typeof STATUS)[keyof typeof STATUS]

export interface PagesResult {
  status: Status | "loading"
  data: { pages: OneNotePage[]; source?: RecentSource } | null
  detail?: string
}

const detailOf = (f: GraphFailure | null | undefined): string | undefined =>
  f && "detail" in f ? f.detail : undefined

function failureOf(first: GraphFailure | null, then?: GraphFailure): PagesResult {
  const detail = chainDetail(detailOf(first), detailOf(then))
  return { status: first?.status ?? STATUS.error, data: null, ...(detail ? { detail } : {}) }
}

type PrimaryOutcome =
  | { kind: "pages"; pages: OneNotePage[] }
  | { kind: "stop"; result: PagesResult }
  | { kind: "fail"; failure: GraphFailure; eligible: boolean }

type RecentOutcome = Awaited<ReturnType<typeof openRecentPages>>

async function fetchAllPages(
  instance: MsalInstance,
  account: MsalAccount,
): Promise<PrimaryOutcome> {
  let last: GraphResult<{ value?: unknown[] }> | null = null
  for (const path of PAGE_QUERIES) {
    last = await graphRequest<{ value?: unknown[] }>(instance, account, {
      path,
      scopes: NOTES_SCOPES,
      retry: 0,
      timeoutMs: ALL_PAGES_TIMEOUT_MS,
      quiet: true,
    })
    if (last.status === STATUS.ready) return { kind: "pages", pages: mapPages(last.data?.value) }
    if (
      last.status !== STATUS.error ||
      last.httpStatus !== 400 ||
      BIG_ACCOUNT_CODES.has(last.code ?? "")
    )
      break
  }
  if (last?.status === STATUS.error && last.httpStatus === 404)
    return { kind: "stop", result: { status: STATUS.ready, data: { pages: [] } } }
  if (last?.status === STATUS.error)
    return { kind: "fail", failure: last, eligible: isBigAccount(last) }
  return { kind: "stop", result: failureOf(last as GraphFailure | null) }
}

const ready = (pages: OneNotePage[], source?: RecentSource | null): PagesResult => ({
  status: STATUS.ready,
  data: source ? { pages, source } : { pages },
})

const fromRecent = (alt: RecentOutcome, first?: GraphFailure): PagesResult =>
  "pages" in alt
    ? ready(alt.pages, alt.source)
    : failureOf(first ?? alt.failure, first ? alt.failure : undefined)

function hedgeTimer(ms: number): { promise: Promise<"hedge">; cancel: () => void } {
  let id: ReturnType<typeof setTimeout> | undefined
  const promise = new Promise<"hedge">((resolve) => {
    id = setTimeout(() => resolve("hedge"), ms)
  })
  return { promise, cancel: () => clearTimeout(id) }
}

export async function fetchOneNotePages(
  instance: MsalInstance,
  account: MsalAccount,
): Promise<PagesResult> {
  const recent = () => openRecentPages(instance, account)
  const primary = fetchAllPages(instance, account)
  const hedge = hedgeTimer(HEDGE_MS)
  const quick = await Promise.race([primary, hedge.promise])
  hedge.cancel()
  if (quick !== "hedge") {
    if (quick.kind === "pages") return ready(quick.pages)
    if (quick.kind === "stop") return quick.result
    if (!quick.eligible) return failureOf(quick.failure)
    return fromRecent(await recent(), quick.failure)
  }

  const alt = recent()
  const first = await Promise.race([
    primary.then((outcome) => ({ from: "primary" as const, outcome })),
    alt.then((outcome) => ({ from: "alt" as const, outcome })),
  ])
  if (first.from === "primary") {
    const p = first.outcome
    if (p.kind === "pages") return ready(p.pages)
    if (p.kind === "stop") return p.result
    return fromRecent(await alt, p.failure)
  }
  const a = first.outcome
  if ("pages" in a && (a.pages.length || a.source)) return fromRecent(a)
  const p = await primary
  if (p.kind === "pages") return ready(p.pages)
  if (p.kind === "stop") return p.result
  return fromRecent(a, p.failure)
}

export interface PatchResult {
  done: number
  failed: { command: PatchCommand; status: string; detail?: string }[]
}

export interface PageContent {
  status: Status
  html: string
  raw: string
  detail?: string
}

const contentCache = createSessionCache<string, PageContent>({
  ttlMs: 15 * 60_000,
  maxEntries: 12,
  name: "onenoteContent",
})

const IMAGE_MAX_BYTES = 3 * 1024 * 1024

function toDataUrl(bytes: Uint8Array, type: string): string {
  let bin = ""
  for (let i = 0; i < bytes.length; i += 0x8000)
    bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000))
  return `data:${type};base64,${btoa(bin)}`
}

async function fetchImage(
  instance: MsalInstance,
  account: MsalAccount,
  ref: ImageRef,
): Promise<string | null> {
  for (const url of ref.urls) {
    if (!isGraphResource(url)) continue
    const res = await graphRequest(instance, account, {
      path: url,
      scopes: NOTES_SCOPES,
      read: "blob",
      retry: 1,
      quiet: true,
    })
    const blob = res.status === STATUS.ready ? res.blob : null
    if (!blob || !blob.size || blob.size > IMAGE_MAX_BYTES) continue
    const bytes = new Uint8Array(await blob.arrayBuffer().catch(() => new ArrayBuffer(0)))
    const type = sniffImageType(bytes, /^image\//i.test(blob.type) ? blob.type : ref.type)
    if (type) return toDataUrl(bytes, type)
  }
  return null
}

async function resolveImages(
  instance: MsalInstance,
  account: MsalAccount,
  html: string,
): Promise<Map<string, string>> {
  const out = new Map<string, string>()
  await Promise.all(
    imageRefs(html).map(async (ref) => {
      const data = await fetchImage(instance, account, ref)
      if (data) out.set(ref.key, data)
    }),
  )
  return out
}

export async function fetchPageContent(
  instance: MsalInstance,
  account: MsalAccount,
  id: string,
  { images = true }: { images?: boolean } = {},
): Promise<PageContent> {
  const key = `${account?.homeAccountId ?? ""}:${id}:${images ? "full" : "text"}`
  const hit = contentCache.get(key)
  if (hit) return hit
  return contentCache.dedupe(key, async (commit) => {
    const res = await graphRequest(instance, account, {
      path: `/me/onenote/pages/${encodeURIComponent(id)}/content`,
      scopes: NOTES_SCOPES,
      read: "blob",
      retry: 1,
      quiet: true,
    })
    if (res.status !== STATUS.ready || !res.blob) {
      const detail = res.status === STATUS.ready ? undefined : detailOf(res)
      return {
        status: res.status === STATUS.ready ? STATUS.error : res.status,
        html: "",
        raw: "",
        ...(detail ? { detail } : {}),
      }
    }
    const raw = await res.blob.text().catch(() => "")
    let html = flattenOneNoteHtml(raw)
    if (images) html = swapImages(html, await resolveImages(instance, account, html))
    const value: PageContent = { status: STATUS.ready, html, raw }
    commit(value)
    return value
  })
}

export const NOTES_WRITE_SCOPES = ["Notes.ReadWrite"]

export async function fetchEditableContent(
  instance: MsalInstance,
  account: MsalAccount,
  id: string,
): Promise<{ status: Status; raw: string }> {
  const res = await graphRequest(instance, account, {
    path: `/me/onenote/pages/${encodeURIComponent(id)}/content?includeIDs=true`,
    scopes: NOTES_WRITE_SCOPES,
    read: "blob",
    retry: 1,
    quiet: true,
  })
  if (res.status !== STATUS.ready || !res.blob)
    return { status: res.status === STATUS.ready ? STATUS.error : res.status, raw: "" }
  return { status: STATUS.ready, raw: await res.blob.text().catch(() => "") }
}

export async function patchPageContent(
  instance: MsalInstance,
  account: MsalAccount,
  id: string,
  commands: PatchCommand[],
): Promise<PatchResult> {
  let done = 0
  const failed: PatchResult["failed"] = []
  for (const command of commands) {
    const res = await graphRequest(instance, account, {
      method: "PATCH",
      path: `/me/onenote/pages/${encodeURIComponent(id)}/content`,
      scopes: NOTES_WRITE_SCOPES,
      body: [command],
      read: "none",
      quiet: true,
    })
    if (res.status === STATUS.ready) done++
    else failed.push({ command, status: res.status, detail: (res as { detail?: string }).detail })
    if (res.status === STATUS.denied && !done) break
  }
  if (done) {
    const acct = account?.homeAccountId ?? ""
    contentCache.delete(`${acct}:${id}:full`)
    contentCache.delete(`${acct}:${id}:text`)
  }
  return { done, failed }
}

export async function fetchSections(
  instance: MsalInstance,
  account: MsalAccount,
): Promise<{ status: Status; sections: OneNoteSection[] }> {
  let last: GraphResult<{ value?: unknown[] }> | null = null
  for (const path of SECTION_QUERIES) {
    last = await graphRequest<{ value?: unknown[] }>(instance, account, {
      path,
      scopes: NOTES_SCOPES,
      retry: 1,
      quiet: true,
    })
    if (last.status === STATUS.ready)
      return { status: STATUS.ready, sections: mapSections(last.data?.value) }
    if (last.status !== STATUS.error || last.httpStatus !== 400) break
  }
  return { status: last?.status ?? STATUS.error, sections: [] }
}

export async function createPage(
  instance: MsalInstance,
  account: MsalAccount,
  sectionId: string,
  html: string,
): Promise<{ status: Status; page: OneNotePage | null; detail?: string }> {
  const res = await graphRequest(instance, account, {
    method: "POST",
    path: `/me/onenote/sections/${encodeURIComponent(sectionId)}/pages`,
    scopes: NOTES_WRITE_SCOPES,
    body: html,
    contentType: "text/html",
    quiet: true,
  })
  if (res.status !== STATUS.ready)
    return { status: res.status, page: null, detail: (res as { detail?: string }).detail }
  return { status: STATUS.ready, page: mapPages([res.data])[0] ?? null }
}
