import { toDay } from "@/lib/rm/engine/dates"

export function cellTarget(plan, p, rid, col) {
  const s = toDay(p.start)
  const e = toDay(p.end)
  const days = col.days.filter((n) => n >= s && n <= e && plan.DT[n] !== "Tatil")
  if (!days.length) return { error: "outside" }
  const cur = plan.PA[p.id]?.[rid]?.[days[0]] || 0
  return { days, cur, week: col.from !== col.to }
}

export function parseHours(v) {
  const t = String(v ?? "").trim()
  if (t === "") return 0
  const h = Math.round(+t)
  return Number.isNaN(h) || h < 0 || h > 24 ? null : h
}

export function cellOverload(kit, pid, rid, days, h) {
  const map = {}
  for (const n of days) if (h > 0) map[n] = h
  const L = kit.evalLoad(pid, rid, map)
  if (!L.ot) return null
  const r = kit.rById.get(rid)
  return { ot: L.ot, peak: L.peak, cap: kit.capN(r, days[0]) }
}
