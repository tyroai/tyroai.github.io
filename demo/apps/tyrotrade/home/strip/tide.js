// Gelgit: önümüzdeki günlerde günde kaç dolar yanıyor. Her geminin süresi dolunca su yükselir, boşaltınca iner.
import { DAY, HOUR } from "../state/time.js"

/** t anında filonun günlük demurajı */
export const burnAt = (ships, t) => ships.reduce((a, s) => a + (s.stage !== "done" && s.clock && s.notice <= t && t >= s.clock.due && t < s.costEnd ? s.clock.rate : 0), 0)
/** Basamaklar: [{ t, v }] değişim anlarıyla */
export function tideOf(ships, t0, t1) {
  const cuts = [t0, ...ships.filter((s) => s.stage !== "done" && s.clock).flatMap((s) => [Math.max(s.clock.due, s.notice), s.costEnd]).filter((t) => t > t0 && t < t1).sort((a, b) => a - b)]
  return cuts.map((t) => ({ t, v: burnAt(ships, t) })).filter((p, i, a) => !i || p.v !== a[i - 1].v)
}
/** Günün toplamı, günün ortasındaki oranla değil saat saat */
export const spentOn = (ships, day) => { let sum = 0; for (let h = 0; h < 24; h++) sum += burnAt(ships, day + h * HOUR) / 24; return sum }
/** Basamaklı su yüzeyi: her değişim 7 saatlik bir eğimle */
export function surface(steps, x, y, x1) {
  const r = Math.max(5, (x(DAY) - x(0)) * 0.16)
  return steps.slice(1).reduce((d, p, i) => { const a = y(steps[i].v), b = y(p.v), px = x(p.t); return `${d}H${px - r}C${px} ${a} ${px} ${b} ${px + r} ${b}` }, `M${x(steps[0].t)} ${y(steps[0].v)}`) + `H${x1}`
}
/** Yüzeyin t anındaki yüksekliği (şamandıralar suyla inip kalkar) */
export function levelAt(steps, x, y, px) {
  const r = Math.max(5, (x(DAY) - x(0)) * 0.16)
  let v = y(steps[0].v)
  for (let i = 1; i < steps.length; i++) { const c = x(steps[i].t), k = Math.min(1, Math.max(0, (px - c + r) / (2 * r))); v += (y(steps[i].v) - v) * (k * k * (3 - 2 * k)) }
  return v
}
/** Üst üste düşen olayları yana açar; gün sırası bozulmaz */
export function spread(list, gap, min, max) {
  const out = [...list].sort((a, b) => a.x - b.x).map((e) => ({ ...e }))
  for (let n = 0; n < 60; n++) {
    let calm = true
    for (let i = 1; i < out.length; i++) { const d = gap - (out[i].x - out[i - 1].x); if (d > 0.5) { calm = false; out[i - 1].x -= d / 2; out[i].x += d / 2 } }
    for (const e of out) e.x = Math.min(max, Math.max(min, e.x))
    if (calm) break
  }
  return out
}
