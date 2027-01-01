import { toAdvance, toExpenses, toLeave } from "@/lib/selfServiceModel"
import type { V2Drafts } from "./v2Api"


export type Draft = { kind: "leave" | "advance" | "expense"; source: unknown }
type Rec = Record<string, unknown> & { kind: string; number?: string; draft?: Draft }
type Data = Record<string, unknown> & {
  leaves?: Rec[] | null
  advances?: Rec[] | null
  expenses?: Rec[] | null
}

const DRAFT = { status: "Draft", statusKind: "draft" }
const LEAVE_STATE = {
  draft: DRAFT,
  rejected: { status: "Rejected", statusKind: "rejected" },
  cancelled: { status: "Cancelled", statusKind: "cancelled" },
} as const

type Extra = { key: string }
const mergeExtra = (own: unknown, more: unknown) => {
  const a = (own as Extra[] | undefined) ?? []
  const b = (more as Extra[] | undefined) ?? []
  const have = new Set(a.map((x) => x.key))
  return [...a, ...b.filter((x) => !have.has(x.key))]
}

type Keys = (r: Rec) => (string | null)[]
const attach = (list: Rec[] | null | undefined, extra: Rec[], keys: Keys) => {
  const byKey = new Map<string, Rec>()
  for (const r of extra) for (const k of keys(r)) if (k != null && !byKey.has(k)) byKey.set(k, r)
  const used = new Set<Rec>()
  const merged = (list ?? []).map((r) => {
    const hit = keys(r)
      .map((k) => (k == null ? undefined : byKey.get(k)))
      .find((h) => h && !used.has(h))
    if (!hit) return r
    used.add(hit)
    const extra = mergeExtra(r.extra, hit.extra)
    return { ...r, extra, status: hit.status, statusKind: hit.statusKind, draft: hit.draft }
  })
  return [...extra.filter((r) => !used.has(r)), ...merged]
}

const dayKey = (d: unknown) => (d instanceof Date ? d.toDateString() : "")
const sameKind = (k: unknown) => (k === "pending" ? "draft" : String(k))

const GUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-([0-9a-f]{4})-([0-9a-f]{12})$/i
export function leaveRecId(r: Rec): string | null {
  const src = (r.draft as Draft | undefined)?.source as { id?: unknown } | undefined
  if (r.draft?.kind === "leave" && src?.id != null) return String(src.id)
  const m = GUID.exec(String(r.id ?? ""))
  if (!m) return null
  const hex = (m[1] + m[2]).match(/../g)!.reverse().join("")
  const id = BigInt(`0x${hex}`)
  return id > 0n ? id.toString() : null
}
const dayLeaveKey = (r: Rec) => `${dayKey(r.start)}|${dayKey(r.end)}|${sameKind(r.statusKind)}`
const leaveKeys: Keys = (r) => {
  const id = leaveRecId(r)
  if (id && !r.draft) return [`id:${id}`]
  return id ? [`id:${id}`, dayLeaveKey(r)] : [dayLeaveKey(r)]
}
const leaveGoneKeys: Keys = (r) => {
  const id = leaveRecId(r)
  return id ? [`id:${id}`] : [dayLeaveKey(r)]
}

type Leave = V2Drafts["leaves"][number]
const leaveRec = (l: Leave) =>
  ({
    ...toLeave({
      id: `v2-leave-${l.id}`,
      start: l.start,
      end: l.end,
      type: l.type,
      days: l.days,
      hours: l.hours,
    }),
    ...(LEAVE_STATE[l.status] ?? DRAFT),
    draft: { kind: "leave", source: l },
  }) as Rec

const num = (r: Rec) => String(r.number ?? "")

function goneKeys(gone: Draft[]) {
  const keys = { leave: new Set<string>(), advance: new Set<string>(), expense: new Set<string>() }
  for (const g of gone) {
    const src = g.source as Record<string, unknown>
    if (g.kind === "leave") for (const k of leaveKeys(leaveRec(src as Leave))) keys.leave.add(k!)
    else keys[g.kind].add(String(src.number ?? ""))
  }
  return keys
}

const PENDING = { status: "Submitted", statusKind: "pending" }
const sentKey = (r: Rec) => (r.kind === "leave" ? `${dayKey(r.start)}|${dayKey(r.end)}` : num(r))

function withSent(list: Rec[] | null | undefined, sent: Rec[]) {
  if (!sent.length) return list
  const keys = new Set(sent.map(sentKey))
  const sentIds = new Set(
    sent.map((r) => (r.kind === "leave" ? leaveRecId(r) : null)).filter(Boolean),
  )
  const seen = new Set<string>()
  const out = (list ?? []).map((r) => {
    const k = sentKey(r)
    if (keys.has(k) && sentIds.has(leaveRecId(r) ?? "")) {
      seen.add(k)
      if (r.statusKind === "rejected" || r.statusKind === "cancelled") return r
    }
    if (!keys.has(k) || r.statusKind === "rejected" || r.statusKind === "cancelled") return r
    seen.add(k)
    return r.statusKind === "draft" ? { ...r, ...PENDING, draft: undefined } : r
  })
  const add = sent
    .filter((r) => !seen.has(sentKey(r)))
    .map((r) => ({ ...r, ...PENDING, draft: undefined }))
  return [...add, ...out]
}

export function mergeV2Drafts(
  data: Data | null,
  drafts: V2Drafts | null,
  gone: Draft[] = [],
  sent: Rec[] = [],
): Data | null {
  if (!data || (!drafts && !gone.length && !sent.length)) return data
  const g = goneKeys(gone)
  const keep = (list: Rec[] | null | undefined, set: Set<string>, keys: Keys) =>
    !list || !set.size ? list : list.filter((r) => !keys(r).some((k) => k != null && set.has(k)))
  const d = drafts ?? { leaves: [], advances: [], expenses: [] }
  const leaves = d.leaves.map(leaveRec)
  const advances = d.advances.map((a) => ({
    ...toAdvance({
      number: a.number,
      date: a.date,
      purpose: a.purpose,
      location: a.destination,
      amount: a.amount,
      currency: a.currency,
      paymentMode: a.payment,
      undocumented: a.undocumented,
      targetCompany: String(a.company ?? "").toUpperCase(),
    }),
    ...DRAFT,
    draft: { kind: "advance", source: a },
  })) as Rec[]
  const expenses = d.expenses.map((e) => {
    const rows = e.lines.length
      ? e.lines.map((l) => ({
          number: e.number,
          order: l.id,
          date: l.date ?? e.date,
          category: l.category,
          amount: l.amount,
          currency: l.currency,
          explanation: l.note,
          company: e.company,
        }))
      : [{ number: e.number, date: e.date, company: e.company }]
    const [report] = toExpenses(rows) as Rec[]
    const lines = e.lines.length ? report.lines : []
    return { ...report, lines, ...DRAFT, draft: { kind: "expense", source: e } }
  }) as Rec[]
  const mix = (
    list: Rec[] | null | undefined,
    extra: Rec[],
    set: Set<string>,
    keys: Keys,
    goneOf: Keys = keys,
  ) => {
    const add = keep(extra, set, goneOf) as Rec[]
    return list === null && !add.length ? null : attach(keep(list, set, goneOf), add, keys)
  }
  const byNum: Keys = (r) => [num(r)]
  const of = (kind: string) => sent.filter((r) => r.kind === kind)
  return {
    ...data,
    leaves: withSent(mix(data.leaves, leaves, g.leave, leaveKeys, leaveGoneKeys), of("leave")),
    advances: withSent(mix(data.advances, advances, g.advance, byNum), of("advance")),
    expenses: withSent(mix(data.expenses, expenses, g.expense, byNum), of("expense")),
  }
}
