import { toIso, weekday } from "./dates"

const num = (v, fallback) => (v != null && Number.isFinite(+v) ? +v : fallback)

export function personHours(r, S) {
  return {
    dh: num(r?.dh, +S.dayHours),
    sup: num(r?.sup, +S.support),
    dev: num(r?.dev, +S.dev),
  }
}

export function capOf(st, plan, r, n) {
  const ty = plan.DT[n]
  if (ty === "Tatil") return 0
  const S = st.settings
  const half = ty === "Arife"
  const { dh, sup, dev } = personHours(r, S)
  if (plan.teams.isFullDay(r)) return Math.round(half ? dh / 2 : dh)
  if (r.closing && plan.closeSet.has(n)) return 0
  return Math.max(0, Math.round((half ? dh / 2 : dh) - (half ? Math.round(sup / 2) : sup) - dev))
}

export function resCap(st, plan, r) {
  const { dh, sup, dev } = personHours(r, st.settings)
  return plan.teams.isFullDay(r) ? dh : Math.max(0, dh - sup - dev)
}

export function workdaysBetween(plan, a, b) {
  if (a == null || b == null) return null
  const sg = a <= b ? 1 : -1
  const lo = Math.min(a, b)
  const hi = Math.max(a, b)
  let c = 0
  for (let n = lo + 1; n <= hi; n++) {
    if (weekday(n) < 5 && plan.hol[toIso(n)] !== "Tatil") c++
  }
  return sg * c
}
