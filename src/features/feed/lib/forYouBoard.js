
export const MARKS = ["pinned", "flagged", "high"]
export const SHELF_COLLAPSE = 4
export const ROW_COLLAPSE = 6
export const STALE_DAYS = 7
export const ASK_MAX = 15
export const TIP_MAX = 3
export const CELEBRATE_MS = 1800

export const LANES = [
  { id: "pinned", tone: "text-brand-ink", test: (m) => Boolean(m?.pinned) },
  { id: "flagged", tone: "text-destructive", test: (m) => m?.flag === "flagged" },
  { id: "high", tone: "text-destructive", test: (m) => m?.importance === "high" },
]

export function matchesMark(m, mark) {
  const lane = LANES.find((l) => l.id === mark)
  return lane ? lane.test(m) : true
}

export function buildLanes(items) {
  const used = new Set()
  const out = []
  for (const lane of LANES) {
    const list = []
    let above = 0
    for (const m of items ?? []) {
      if (!lane.test(m)) continue
      if (used.has(m.id)) {
        above += 1
        continue
      }
      used.add(m.id)
      list.push(m)
    }
    if (list.length) out.push({ id: lane.id, items: list, above })
  }
  return out
}

export function markCounts(items) {
  const out = { pinned: 0, flagged: 0, high: 0 }
  for (const m of items ?? []) for (const lane of LANES) if (lane.test(m)) out[lane.id] += 1
  return out
}

function priorityOf(items) {
  return (items ?? []).filter((m) => m?.flag === "flagged" || m?.importance === "high")
}

const time = (m) => m?.received?.getTime?.() ?? 0
const newest = (a, b) => time(b) - time(a)
const oldest = (a, b) => time(a) - time(b)

function ranked(cands) {
  const steps = [
    cands.filter((m) => m.importance === "high" && !m.isRead).sort(newest),
    cands.filter((m) => m.flag === "flagged" && !m.isRead).sort(newest),
    cands.filter((m) => m.flag === "flagged").sort(oldest),
    cands.filter((m) => m.importance === "high").sort(newest),
  ]
  const seen = new Set()
  const out = []
  for (const step of steps) for (const m of step) if (!seen.has(m.id) && seen.add(m.id)) out.push(m)
  return out
}

export function nextUp(items, { opened, sent } = {}) {
  const cands = priorityOf(items).filter((m) => !opened?.has(m.id) && !sent?.has(m.id))
  return ranked(cands)[0] ?? null
}

function localDay(t) {
  const d = new Date(t)
  return `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`
}

export function summarize(items, now) {
  const list = [...(items ?? [])].sort(newest)
  const today = localDay(now)
  return {
    total: list.length,
    unread: list.filter((m) => !m.isRead),
    today: list.filter((m) => m.received && localDay(m.received.getTime()) === today),
  }
}

export function oldestFlagged(items) {
  const flagged = (items ?? []).filter((m) => m.flag === "flagged" && m.received)
  return flagged.length ? flagged.sort(oldest)[0] : null
}

export function isStale(m, now) {
  return (
    m?.flag === "flagged" && Boolean(m.received) && now - m.received.getTime() >= STALE_DAYS * 864e5
  )
}
