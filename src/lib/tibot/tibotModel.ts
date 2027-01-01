import type { Bucket, SourceKey, TicketList, TicketRow } from "./tibotApi"


export type BucketId = "assigned" | "mine" | "team"
export const BUCKETS: BucketId[] = ["assigned", "mine", "team"]

export interface BucketView {
  id: BucketId
  count: number
  items: TicketRow[]
  overdue: number
  truncated: boolean
  more: { key: SourceKey; after: string }[]
}

const XURRENT = "/tibot#"

const time = (iso?: string | null): number => {
  const ms = iso ? Date.parse(iso) : NaN
  return Number.isNaN(ms) ? 0 : ms
}

export function isOverdue(row: TicketRow, now: number = Date.now()): boolean {
  if (row.status === "waiting_for_customer") return false
  const at = time(row.nextTargetAt) || time(row.resolutionTargetAt)
  return at > 0 && at < now
}

export const targetDate = (row: TicketRow): string | null =>
  time(row.nextTargetAt) ? (row.nextTargetAt as string) : null

const byUpdated = (a: TicketRow, b: TicketRow) => time(b.updatedAt) - time(a.updatedAt)

export const MAX_ITEMS = 500

export const SOURCES: Record<BucketId, SourceKey[]> = {
  mine: ["by", "for"],
  assigned: ["assigned"],
  team: ["team"],
}

export type Pages = Partial<Record<SourceKey, Bucket[]>>

function merge(sources: Bucket[][]) {
  const seen = new Map<string, TicketRow>()
  let total = 0
  const more: { key: number; after: string }[] = []
  sources.forEach((chain, i) => {
    total += chain[0]?.totalCount ?? 0
    for (const page of chain)
      for (const r of page?.nodes ?? []) if (!seen.has(r.requestId)) seen.set(r.requestId, r)
    const last = chain[chain.length - 1]?.pageInfo
    if (last?.hasNextPage && last.endCursor) more.push({ key: i, after: last.endCursor })
  })
  const items = [...seen.values()].sort(byUpdated)
  return { items, total: more.length ? Math.max(items.length, total) : items.length, more }
}

export function buckets(
  list: TicketList | null | undefined,
  now: number = Date.now(),
  pages: Pages = {},
): BucketView[] {
  return BUCKETS.map((id) => {
    const keys = SOURCES[id]
    const chains = keys.map((k) => [list?.[k], ...(pages[k] ?? [])].filter(Boolean) as Bucket[])
    const { items, total, more } = merge(chains)
    const capped = items.length >= MAX_ITEMS
    return {
      id,
      count: total,
      items,
      overdue: items.filter((r) => isOverdue(r, now)).length,
      truncated: more.length > 0,
      more: capped ? [] : more.map((m) => ({ key: keys[m.key], after: m.after })),
    }
  })
}

export function defaultBucket(views: BucketView[]): BucketId {
  return views.find((v) => v.count > 0)?.id ?? "mine"
}

export type Tone = "warning" | "info" | "success" | "neutral" | "danger"

export function statusTone(status: string): Tone {
  switch (status) {
    case "waiting_for_customer":
    case "unclaimed":
      return "warning"
    case "in_progress":
    case "accepted":
      return "info"
    case "completed":
      return "success"
    case "declined":
      return "danger"
    default:
      return "neutral"
  }
}

export const KNOWN_STATUS = [
  "declined",
  "on_backlog",
  "assigned",
  "unclaimed",
  "accepted",
  "in_progress",
  "waiting_for",
  "waiting_for_customer",
  "workflow_pending",
  "completed",
]

export function ticketUrl(id: string, staff: boolean): string {
  return `${XURRENT}${staff ? "" : "/self-service"}/requests/${encodeURIComponent(id)}`
}

export function bucketUrl(id: BucketId): string {
  return id === "mine" ? `${XURRENT}/self-service/requests` : `${XURRENT}/inbox`
}

export type NoteImageRef = { key: string; w?: number; h?: number }

export function noteText(raw: string): { text: string; images: number; refs: NoteImageRef[] } {
  const refs: NoteImageRef[] = []
  const text = String(raw ?? "")
    .replace(/\r\n?/g, "\n")
    .replace(/!\[[^\]]*\]\(([^)]*)\)(\{[^}]*\})?/g, (_, key: string, attrs?: string) => {
      const size = /(?:^|[\s{:])size="(\d+)x(\d+)"/.exec(attrs ?? "")
      refs.push(size ? { key: key.trim(), w: +size[1], h: +size[2] } : { key: key.trim() })
      return ""
    })
    .replace(/<@\d+\|([^>]+)>/g, "@$1")
    .replace(/\[([^\]]+)\]\((https?:[^)\s]+)\)/g, (_, label: string, url: string) =>
      label === url ? url : `${label} (${url})`,
    )
    .replace(/\n{3,}/g, "\n\n")
    .trim()
  return { text, images: refs.length, refs }
}

export function splitLinks(text: string): [string, boolean][] {
  const out: [string, boolean][] = []
  const re = /https?:\/\/[^\s)]+/g
  let last = 0
  for (const m of text.matchAll(re)) {
    const at = m.index ?? 0
    if (at > last) out.push([text.slice(last, at), false])
    out.push([m[0], true])
    last = at + m[0].length
  }
  if (last < text.length) out.push([text.slice(last), false])
  return out
}

export function matches(row: TicketRow, query: string): boolean {
  const q = fold(query)
  if (!q) return true
  const hay = fold(
    [
      row.requestId,
      row.subject,
      row.team?.name,
      row.member?.name,
      row.requestedFor?.name,
      row.requestedBy?.name,
      row.serviceInstance?.name,
    ]
      .filter(Boolean)
      .join(" "),
  )
  return q.split(/\s+/).every((w) => hay.includes(w))
}

function fold(s: string): string {
  return String(s ?? "")
    .toLocaleLowerCase("tr")
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/ı/g, "i")
    .trim()
}

export function counterpart(row: TicketRow, bucket: BucketId): string {
  if (bucket === "mine") return row.member?.name ?? row.team?.name ?? ""
  return row.requestedFor?.name ?? row.requestedBy?.name ?? ""
}

export function statusKey(row: Pick<TicketRow, "status" | "member">): string {
  return row.status === "assigned" && !row.member ? "unclaimed" : row.status
}

export function statusLabel(t: (key: string) => string, key: string, mine = false): string {
  if (key === "waiting_for_customer")
    return t(mine ? "tibot.status.waiting_for_you" : "tibot.status.waiting_for_customer")
  return KNOWN_STATUS.includes(key) ? t(`tibot.status.${key}`) : key
}

export const serviceOf = (row: TicketRow): string =>
  row.serviceInstance?.service?.name ?? row.serviceInstance?.name ?? ""

export function monthKey(iso: string): string {
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return ""
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`
}

export interface TicketFilters {
  status?: string | null
  service?: string | null
  month?: string | null
  member?: string | null
  query?: string
}

export const NO_MEMBER = "__unassigned"

const FILTER_KEYS = ["status", "service", "month", "member"] as const
type FilterKey = (typeof FILTER_KEYS)[number]
const valueOf: Record<FilterKey, (r: TicketRow) => string> = {
  status: statusKey,
  service: serviceOf,
  month: (r) => monthKey(r.createdAt),
  member: (r) => r.member?.name?.trim() || NO_MEMBER,
}

export const hasFilters = (f: TicketFilters): boolean =>
  Boolean(f.query || FILTER_KEYS.some((k) => f[k]))

export function filterRows(items: TicketRow[], f: TicketFilters, skip?: FilterKey): TicketRow[] {
  return items.filter(
    (r) =>
      FILTER_KEYS.every((k) => k === skip || !f[k] || valueOf[k](r) === f[k]) &&
      matches(r, f.query ?? ""),
  )
}

export function facetOptions(items: TicketRow[], f: TicketFilters, key: FilterKey) {
  const counts = new Map<string, number>()
  for (const r of filterRows(items, f, key)) {
    const v = valueOf[key](r)
    if (v) counts.set(v, (counts.get(v) ?? 0) + 1)
  }
  const list = [...counts].map(([k, count]) => ({ key: k, count }))
  return key === "month"
    ? list.sort((a, b) => b.key.localeCompare(a.key))
    : list.sort((a, b) => b.count - a.count || a.key.localeCompare(b.key))
}

export function groupByMonth(items: TicketRow[]): { key: string; items: TicketRow[] }[] {
  const sorted = [...items].sort((a, b) => time(b.createdAt) - time(a.createdAt))
  const groups: { key: string; items: TicketRow[] }[] = []
  for (const r of sorted) {
    const k = monthKey(r.createdAt)
    const last = groups[groups.length - 1]
    if (last?.key === k) last.items.push(r)
    else groups.push({ key: k, items: [r] })
  }
  return groups
}
