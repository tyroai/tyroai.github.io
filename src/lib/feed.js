import { graphGet, STATUS } from "@/lib/graph"
import { FEED, FEED_SOURCES, sourceForAddress } from "@/lib/feedPolicy"
import { cleanPreview } from "./feedPreview"
export { namesFromSubject, peopleRows } from "./feedPeople"


const SELECT =
  "id,internetMessageId,subject,from,receivedDateTime,bodyPreview,hasAttachments,webLink,isRead,flag,importance"

const PIN_PROP = "SystemTime 0x0F02"
const PIN_EXPAND = `singleValueExtendedProperties($filter=id eq '${PIN_PROP}')`

const QUERY_VARIANTS = [
  { ordered: true, pins: true },
  { ordered: true, pins: false },
  { ordered: false, pins: true },
  { ordered: false, pins: false },
]
let variantStep = 0

export function resetFeedQuery() {
  variantStep = 0
  markedStep = { pinned: 0, flagged: 0, high: 0 }
  skipFolders = null
  skipFoldersInflight = null
}

const PIN_ID_RE = /^systemtime\s+0x0*f02$/i

export function isPinnedMessage(message) {
  const prop = (message?.singleValueExtendedProperties ?? []).find((p) =>
    PIN_ID_RE.test(p?.id ?? ""),
  )
  const year = prop?.value ? new Date(prop.value).getUTCFullYear() : NaN
  return Number.isFinite(year) && year >= 4500
}

export function lookbackIso(now = new Date()) {
  const d = new Date(now)
  d.setMonth(d.getMonth() - FEED.lookbackMonths)
  d.setHours(0, 0, 0, 0)
  return d.toISOString()
}

function odataString(value) {
  return `'${String(value).replace(/'/g, "''")}'`
}

export function feedFilter(addresses) {
  const list = addresses.filter(Boolean)
  if (!list.length) return null
  return list.map((a) => `from/emailAddress/address eq ${odataString(a)}`).join(" or ")
}

export function foldTr(value) {
  return String(value ?? "")
    .replace(/[İI]/g, "i")
    .replace(/ı/g, "i")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/ş/g, "s")
    .replace(/ğ/g, "g")
    .replace(/ü/g, "u")
    .replace(/ö/g, "o")
    .replace(/ç/g, "c")
}

export function matchesAny(text, patterns) {
  const hay = foldTr(text)
  return patterns.some((p) => hay.includes(foldTr(p)))
}

export function toPost(message) {
  if (!sourceForAddress(message?.from?.emailAddress?.address ?? "")) return null
  return toMailItem(message)
}

function firstPagePath(filter, variant) {
  const scoped = `receivedDateTime ge ${lookbackIso()} and (${filter})`
  const params = new URLSearchParams({
    $select: SELECT,
    $top: String(FEED.pageSize),
    $filter: scoped,
  })
  if (variant.ordered) params.set("$orderby", "receivedDateTime desc")
  if (variant.pins) params.set("$expand", PIN_EXPAND)
  return `/me/messages?${params.toString()}`
}

function toPage(res, ordered) {
  if (res.status !== STATUS.ready) {
    return {
      status: res.status,
      posts: [],
      nextLink: null,
      error: res.error,
      httpStatus: res.httpStatus,
      detail: res.detail,
    }
  }
  const posts = (res.data.value ?? []).map(toPost).filter(Boolean)
  if (!ordered) posts.sort((a, b) => (b.received?.getTime() ?? 0) - (a.received?.getTime() ?? 0))
  return { status: STATUS.ready, posts, nextLink: res.data["@odata.nextLink"] ?? null }
}

export async function fetchFeedPage(instance, account, { nextLink, addresses } = {}) {
  if (nextLink) {
    const res = await graphGet(instance, account, { path: nextLink, scopes: ["Mail.Read"] })
    return toPage(res, QUERY_VARIANTS[variantStep].ordered)
  }

  const filter = feedFilter(addresses ?? FEED_SOURCES.map((s) => s.address))
  if (!filter) return { status: STATUS.ready, posts: [], nextLink: null }

  const last = QUERY_VARIANTS.length - 1
  for (let step = variantStep; ; step = Math.max(step + 1, variantStep)) {
    const variant = QUERY_VARIANTS[step]
    const res = await graphGet(instance, account, {
      path: firstPagePath(filter, variant),
      scopes: ["Mail.Read"],
    })
    if (res.status === STATUS.error && res.httpStatus === 400 && step < last) {
      variantStep = Math.max(variantStep, step + 1)
      console.info(
        `[feed] sorgu reddedildi (sıralı: ${variant.ordered}, sabitleme: ${variant.pins}); bir alt biçim deneniyor:`,
        res.code ?? "",
        res.error ?? "",
      )
      continue
    }
    return toPage(res, variant.ordered)
  }
}

const MARKED_TOP = 25
const FLAGGED_MONTHS = 12
const HIGH_DAYS = 30
let markedStep = { pinned: 0, flagged: 0, high: 0 }

const MARKED_SELECT = `${SELECT},isDraft,parentFolderId`
const SKIP_ALWAYS = ["drafts", "deleteditems", "junkemail"]
const SKIP_HIGH = ["sentitems"]
let skipFolders = null
let skipFoldersInflight = null

function wellKnownFolderIds(instance, account) {
  const key = account?.homeAccountId ?? ""
  if (skipFolders?.key === key) return Promise.resolve(skipFolders.ids)
  if (skipFoldersInflight?.key === key) return skipFoldersInflight.promise
  const promise = (async () => {
    const ids = new Map()
    const names = [...SKIP_ALWAYS, ...SKIP_HIGH]
    const found = await Promise.all(
      names.map((name) =>
        graphGet(instance, account, {
          path: `/me/mailFolders/${name}?$select=id`,
          scopes: ["Mail.Read"],
          retry: 1,
        }),
      ),
    )
    found.forEach((res, i) => {
      if (res.status === STATUS.ready && res.data?.id) ids.set(names[i], res.data.id)
    })
    if (ids.size === SKIP_ALWAYS.length + SKIP_HIGH.length) skipFolders = { key, ids }
    return ids
  })().finally(() => {
    if (skipFoldersInflight?.promise === promise) skipFoldersInflight = null
  })
  skipFoldersInflight = { key, promise }
  return promise
}

export function keepMarkedMessage(message, kind, folderIds) {
  if (message?.isDraft === true) return false
  const folder = message?.parentFolderId
  if (!folder || !folderIds?.size) return true
  const names = kind === "high" ? [...SKIP_ALWAYS, ...SKIP_HIGH] : SKIP_ALWAYS
  return !names.some((n) => folderIds.get(n) === folder)
}

export function toMailItem(message) {
  if (!message?.id) return null
  const address = message.from?.emailAddress?.address ?? ""
  const source = sourceForAddress(address)
  const received = message.receivedDateTime ? new Date(message.receivedDateTime) : null
  return {
    id: message.id,
    messageId: message.internetMessageId ?? null,
    tag: source?.tag ?? null,
    accent: source?.accent ?? null,
    address: address.toLowerCase(),
    author: message.from?.emailAddress?.name?.trim() || address,
    subject: message.subject?.trim() || "",
    preview: cleanPreview(message.bodyPreview, message.subject),
    received,
    hasAttachments: Boolean(message.hasAttachments),
    webLink: message.webLink ?? null,
    isRead: Boolean(message.isRead),
    pinned: isPinnedMessage(message),
    flag: ["flagged", "complete"].includes(message.flag?.flagStatus)
      ? message.flag.flagStatus
      : null,
    importance: ["high", "low"].includes(message.importance) ? message.importance : null,
  }
}

function sinceIso({ months = 0, days = 0 }) {
  const d = new Date()
  if (months) d.setMonth(d.getMonth() - months)
  if (days) d.setDate(d.getDate() - days)
  d.setHours(0, 0, 0, 0)
  return d.toISOString()
}

const PIN_BY_VALUE = `singleValueExtendedProperties/any(ep:ep/id eq '${PIN_PROP}' and cast(ep/value, Edm.DateTimeOffset) ge 4000-01-01T00:00:00Z)`
const PIN_BY_PRESENCE = `singleValueExtendedProperties/any(ep:ep/id eq '${PIN_PROP}')`

function markedLadder(kind) {
  if (kind === "flagged") {
    const since = sinceIso({ months: FLAGGED_MONTHS })
    return [
      {
        params: {
          $filter: `receivedDateTime ge ${since} and flag/flagStatus eq 'flagged'`,
          $orderby: "receivedDateTime desc",
          $expand: PIN_EXPAND,
        },
      },
      { params: { $filter: "flag/flagStatus eq 'flagged'", $expand: PIN_EXPAND } },
      { params: { $filter: "flag/flagStatus eq 'flagged'" } },
    ]
  }
  if (kind === "high") {
    const since = sinceIso({ days: HIGH_DAYS })
    const recent = (m) => m.received && m.received.toISOString() >= since
    return [
      {
        params: {
          $filter: `receivedDateTime ge ${since} and importance eq 'high'`,
          $orderby: "receivedDateTime desc",
          $expand: PIN_EXPAND,
        },
      },
      { params: { $filter: "importance eq 'high'", $expand: PIN_EXPAND }, keep: recent },
      { params: { $filter: "importance eq 'high'" }, keep: recent },
    ]
  }
  return [
    { params: { $filter: PIN_BY_VALUE, $expand: PIN_EXPAND }, keep: (m) => m.pinned },
    { params: { $filter: PIN_BY_PRESENCE, $expand: PIN_EXPAND }, keep: (m) => m.pinned },
    {
      path: "/me/mailFolders/inbox/messages",
      params: { $orderby: "receivedDateTime desc", $expand: PIN_EXPAND },
      top: 50,
      keep: (m) => m.pinned,
      partial: true,
    },
  ]
}

async function fetchMarked(instance, account, kind, folderIds) {
  const ladder = markedLadder(kind)
  const last = ladder.length - 1
  for (let step = markedStep[kind]; ; step = Math.max(step + 1, markedStep[kind])) {
    const rung = ladder[step]
    const params = new URLSearchParams({
      $select: MARKED_SELECT,
      $top: String(rung.top ?? MARKED_TOP),
      ...rung.params,
    })
    const res = await graphGet(instance, account, {
      path: `${rung.path ?? "/me/messages"}?${params.toString()}`,
      scopes: ["Mail.Read"],
      retry: 2,
    })
    if (res.status === STATUS.error && res.httpStatus === 400 && step < last) {
      markedStep = { ...markedStep, [kind]: Math.max(markedStep[kind], step + 1) }
      console.info(
        `[feed] önemli/${kind} sorgusu reddedildi (basamak ${step}); bir alt biçim deneniyor:`,
        res.code ?? "",
        res.error ?? "",
      )
      continue
    }
    if (res.status !== STATUS.ready) return { status: res.status, items: [], detail: res.detail }
    const capped =
      !rung.partial &&
      (Boolean(res.data?.["@odata.nextLink"]) ||
        (res.data?.value?.length ?? 0) >= (rung.top ?? MARKED_TOP))
    let items = (res.data.value ?? [])
      .filter((m) => keepMarkedMessage(m, kind, folderIds))
      .map(toMailItem)
      .filter(Boolean)
    if (rung.keep) items = items.filter(rung.keep)
    return { status: STATUS.ready, items, partial: Boolean(rung.partial), capped }
  }
}

export async function fetchImportantMail(instance, account) {
  const kinds = ["pinned", "flagged", "high"]
  const folderIds = await wellKnownFolderIds(instance, account)
  const results = await Promise.all(
    kinds.map(async (kind) => ({
      kind,
      ...(await fetchMarked(instance, account, kind, folderIds)),
    })),
  )
  const ok = results.filter((r) => r.status === STATUS.ready)
  if (!ok.length) {
    const denied = results.find((r) => r.status === STATUS.denied)
    return {
      status: denied ? STATUS.denied : (results[0]?.status ?? STATUS.error),
      detail: (denied ?? results[0])?.detail,
      items: [],
      missing: kinds,
      capped: {},
    }
  }
  const byId = new Map()
  for (const r of ok) {
    for (const item of r.items) {
      const prev = byId.get(item.id)
      byId.set(item.id, prev ? { ...prev, pinned: prev.pinned || item.pinned } : item)
    }
  }
  const items = [...byId.values()].sort(
    (a, b) => (b.received?.getTime() ?? 0) - (a.received?.getTime() ?? 0),
  )
  return {
    status: STATUS.ready,
    items,
    missing: results.filter((r) => r.status !== STATUS.ready).map((r) => r.kind),
    detail: results.find((r) => r.status !== STATUS.ready)?.detail,
    pinnedPartial: Boolean(results.find((r) => r.kind === "pinned")?.partial),
    capped: Object.fromEntries(ok.map((r) => [r.kind, Boolean(r.capped)])),
  }
}

export function mergeTimeline(posts, marked, { hasMore = false } = {}) {
  if (!marked?.length) return posts
  const seen = new Set(posts.map((p) => p.id))
  const time = (p) => p.received?.getTime() ?? 0
  const floor = hasMore && posts.length ? Math.min(...posts.map(time)) : -Infinity
  const extra = []
  for (const m of marked) {
    if (seen.has(m.id) || time(m) < floor) continue
    extra.push(m.tag ? m : { ...m, personal: true })
  }
  if (!extra.length) return posts
  return [...posts, ...extra].sort((a, b) => time(b) - time(a))
}

export async function fetchMailById(instance, account, id) {
  const res = await graphGet(instance, account, {
    path: `/me/messages/${encodeURIComponent(id)}?$select=${SELECT}&$expand=${encodeURIComponent(PIN_EXPAND)}`,
    scopes: ["Mail.Read"],
  })
  if (res.status === STATUS.error && res.httpStatus === 400) {
    const plain = await graphGet(instance, account, {
      path: `/me/messages/${encodeURIComponent(id)}?$select=${SELECT}`,
      scopes: ["Mail.Read"],
    })
    return plain.status === STATUS.ready ? toMailItem(plain.data) : null
  }
  return res.status === STATUS.ready ? toMailItem(res.data) : null
}

export async function fetchPostById(
  instance,
  account,
  id,
  { pins = QUERY_VARIANTS[variantStep].pins } = {},
) {
  const expand = pins ? `&$expand=${encodeURIComponent(PIN_EXPAND)}` : ""
  const res = await graphGet(instance, account, {
    path: `/me/messages/${encodeURIComponent(id)}?$select=${SELECT}${expand}`,
    scopes: ["Mail.Read"],
  })
  if (res.status === STATUS.error && res.httpStatus === 400 && pins) {
    return fetchPostById(instance, account, id, { pins: false })
  }
  if (res.status !== STATUS.ready) return null
  return toPost(res.data)
}

export function deriveHighlights(posts, kind, now = Date.now()) {
  const cfg = FEED.people
  const patterns = kind === "birthday" ? cfg.birthdayPatterns : cfg.joinerPatterns
  const days = kind === "birthday" ? cfg.birthdayDays : cfg.joinerDays
  const since = now - days * 24 * 60 * 60 * 1000
  return (
    posts
      .filter((p) => p.tag === "ik")
      .filter((p) => p.received && p.received.getTime() >= since)
      .filter((p) => matchesAny(`${p.subject} ${p.preview}`, patterns))
      .slice(0, cfg.limit)
  )
}

export function searchPosts(posts, query) {
  const words = foldTr(query).split(/\s+/).filter(Boolean)
  if (!words.length) return posts
  return posts.filter((p) => {
    const hay = foldTr(`${p.subject} ${p.preview} ${p.author}`)
    return words.every((w) => hay.includes(w))
  })
}
