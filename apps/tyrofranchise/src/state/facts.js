// Gerçekler: tohum dünya + kullanıcının yaptıkları. Bayi × ay toplamları tek geçişte kurulur; bütün seçiciler buradan okur.
import { GRACE, MONTHLY, VAT, YEAR } from "../data/catalog.js"
import { DEALERS, NONE, P, priceAt, S } from "../data/world.js"
import { END, monthOf, NOW, POINTS } from "../data/time.js"
import { memo, ops, view } from "./store.js"

export const COLS = POINTS + 1       // 25 nokta + "90 gün önce"
export const AGO = POINTS            // 90 gün önceki sütun
const N = DEALERS.length, AT = [...END, -90]
const grid = () => new Float64Array(N * COLS)

/** Vade günü (0 = bugün) → "canlı mı": son ödemenin vadesi en çok GRACE gün geçmiş */
export const isLive = (due, stop = NONE) => Math.min(due + GRACE, stop - 1) >= 0
export const lenOf = (s) => (S.plan[s] ? MONTHLY : YEAR)
export const vatOf = (net) => Math.round(net * VAT)

export const facts = memo(() => {
  const o = ops.get(), n = S.n, due = S.due.slice(0, n), stop = S.stop.slice(0, n), end = new Int16Array(n), net = S.net.slice(0, n), back = new Uint8Array(n)
  for (const k in o.grace) due[k] += o.grace[k]
  for (const k in o.gone) stop[k] = 0
  const extra = Object.keys(o.paid).map(Number).filter((s) => s < n)
  const pays = { n: P.n + extra.length, sub: P.sub.slice(0, P.n + extra.length), day: P.day.slice(0, P.n + extra.length), due: P.due.slice(0, P.n + extra.length), kind: P.kind.slice(0, P.n + extra.length), net: P.net.slice(0, P.n + extra.length), refund: P.refund.slice(0, P.n + extra.length) }
  extra.forEach((s, j) => {
    const k = P.n + j, price = priceAt(S.pkg[s], S.plan[s], 0), late = due[s] < -GRACE
    pays.sub[k] = s; pays.day[k] = 0; pays.due[k] = due[s]; pays.kind[k] = 1; pays.net[k] = price; pays.refund[k] = NONE
    if (late) back[s] = 1 // geri kazanılan: geçmişteki boşluk kapanmaz, bugün yeniden canlıdır
    net[s] = price; due[s] = (late ? 0 : due[s]) + lenOf(s); stop[s] = NONE
  })
  const M = { live: grid(), first: grid(), renew: grid(), gross: grid(), refund: grid(), refundGross: grid(), claw: grid(), fresh: grid(), lost: grid(), fresh30: grid(), lost30: grid(), fresh90: grid(), lost90: grid(), rev30: grid(), ren: grid(), lap: grid(), ren12: grid(), lap12: grid() }
  /** Olay gününü, onu gören bütün pencerelere (son `w` gün) yaz */
  const seen = (g, d, day, w, v) => { for (let k = 0; k < COLS; k++) if (day <= AT[k] && day > AT[k] - w) g[d * COLS + k] += v }
  for (let s = 0; s < n; s++) {
    const d = S.dealer[s], row = d * COLS, e = (end[s] = Math.min(due[s] + GRACE, stop[s] - 1)), last = back[s] ? S.due[s] + GRACE : e, start = S.start[s]
    for (let k = 0; k < COLS; k++) if (start <= AT[k] && AT[k] <= last) M.live[row + k]++
    if (back[s]) M.live[row + NOW]++
    const m = monthOf(start), gone = last + 1
    if (m >= 0) { M.fresh[row + m]++; seen(M.fresh30, d, start, 30, 1); seen(M.fresh90, d, start, 90, 1) }
    if (gone <= 0) {
      const g = monthOf(gone)
      if (g >= 0) { M.lost[row + g]++; seen(M.lost30, d, gone, 30, 1); seen(M.lost90, d, gone, 90, 1) }
      if (!S.plan[s] && (stop[s] === NONE || o.gone[s])) { if (g >= 0) M.lap[row + g]++; seen(M.lap12, d, gone, 365, 1) }
    }
  }
  for (let p = 0; p < pays.n; p++) {
    const s = pays.sub[p], d = S.dealer[s], row = d * COLS, day = pays.day[p], m = monthOf(day), v = pays.net[p]
    M[pays.kind[p] ? "renew" : "first"][row + m] += v; M.gross[row + m] += v + vatOf(v)
    seen(M.rev30, d, day, 30, v)
    if (pays.kind[p] && !S.plan[s]) { M.ren[row + m]++; seen(M.ren12, d, day, 365, 1) }
    if (pays.refund[p] !== NONE) { const r = monthOf(pays.refund[p]); M.refund[row + r] += v; M.refundGross[row + r] += v + vatOf(v); M.claw[row + r] += v; seen(M.rev30, d, pays.refund[p], 30, -v) }
  }
  return { due, stop, end, net, back, pays, M }
}, ["paid", "grace", "gone"])

/** Bayi gözü tek yerden süzer: her seçici bayileri `mine(i)` ile geçirir */
export const mine = (i) => { const v = view.get().dealer; return !v || idOf(i) === v }
const idOf = (i) => DEALERS[i]?.id
export const cell = (g, i, k) => (i < N ? g[i * COLS + k] : 0)
/** Kapsamdaki bayilerin toplamı: total("live", 24) */
export function total(name, k) { const g = facts().M[name]; let t = 0; for (let i = 0; i < N; i++) if (mine(i)) t += g[i * COLS + k]; return t }
/** Yenileme gücü (son 365 gün, yıllık abonelik): { rate, n } · rate karar yoksa null */
export const breathOf = (ren, lap) => ({ rate: ren + lap ? ren / (ren + lap) : null, n: ren + lap })
