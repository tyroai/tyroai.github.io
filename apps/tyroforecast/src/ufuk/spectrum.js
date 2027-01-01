// Tayf: beklenen satışın katmanlarına ayrılması. Her bandın kalınlığı o katmanın haftalık payıdır; bant yer değiştirir, kalınlığı değişmez.
// Kapalıyken bantlar üst üste durur ve üst kenarları tam tahmin çizgisidir; açılınca her biri kendi ışınına iner (üstü artı, altı eksi).
import { MONTHS, weeksOfMonth, N } from "./calendar.js"
import { curve, sum } from "@tyro/ui"
import { alpha, light2d, mix, smooth, soft, stem } from "./paint.js"

/** Alttan üste: zemin (düzey, kırılmayan ışık), sonra mordan kırmızıya gerçek bir tayf sırası */
const ORDER = ["duzey", "duzeltme", "fiyat", "egilim", "kampanya", "mevsim", "takvim"]
export const TONE = { duzey: "var(--ty-ink)", egilim: "var(--ty-c1)", mevsim: "var(--ty-c2)", takvim: "var(--ty-c3)", fiyat: "var(--ty-c4)", kampanya: "var(--ty-c5)", duzeltme: "var(--ty-ink-3)" }
const INK = { duzey: "ink", egilim: "c1", mevsim: "c2", takvim: "c3", fiyat: "c4", kampanya: "c5", duzeltme: "ink3" }

/** Katmanların takvim ayı toplamları: hepsi + gerçekleşen = kahraman rakam. [{ key, label, v }] */
export function layerTotals(w, sel, unit, m) {
  const share = new Float64Array(80)
  for (const x of MONTHS.slice(0, m)) for (const [i, f] of weeksOfMonth(x.key)) if (i >= N) share[i - N] += f
  const done = sum(w.months(sel, unit).slice(0, m), (x) => x.done), out = w.layers(sel, unit).map((l) => { let v = 0; l.v.forEach((q, i) => { v += q * share[i] }); return { key: l.key, label: l.label, v } })
  return done > 0 ? [{ key: "gercek", label: "Gerçekleşen", v: done }, ...out] : out
}
/** Işınların yeri: aynı ölçekte, birbirine değmeden. → { lanes: [{ key, label, v, was, before, y }], k (px / birim) } */
export function lanesOf(layers, plan, n, top, base, { gap = 20, min = 34 } = {}) {
  const by = Object.fromEntries(layers.map((l) => [l.key, l])), old = plan && Object.fromEntries(plan.map((l) => [l.key, l])), before = new Float64Array(n), lanes = []
  for (const key of ORDER) {
    const l = by[key], v = Float64Array.from({ length: n }, (_, i) => soft(l.v, i)), up = Math.max(0, ...v), dn = Math.max(0, ...v.map((q) => -q))
    if (key === "duzeltme" && up + dn < 1) continue
    lanes.push({ key, label: l.label, v, up, dn, before: before.slice(), was: old && Float64Array.from({ length: n }, (_, i) => soft(old[key].v, i)) })
    for (let i = 0; i < n; i++) before[i] += v[i]
  }
  const need = (k) => sum(lanes, (l) => Math.max(min, (l.up + l.dn) * k + gap)), room = base - top
  let a = 0, b = room / sum(lanes, (l) => l.up + l.dn)
  for (let q = 0; q < 30; q++) { const m = (a + b) / 2; if (need(m) > room) b = m; else a = m }
  let y = base
  for (const l of lanes) { const body = (l.up + l.dn) * a, air = Math.max(min, body + gap) - body, foot = l.key === "duzey" ? 0 : air / 2; l.y = y - foot - l.dn * a; y -= body + (l.key === "duzey" ? air / 2 : air) }
  return { lanes, k: a }
}
/** Taşın dokunduğu ışın: tatil takvimi, zam fiyatı, kampanya kampanyayı büker */
export const RAY = { takvim: "takvim", zam: "fiyat", kampanya: "kampanya" }
/** Dalganın haftadaki ilerleyişi: 0 demet, 1 tam ayrılmış */
const SPREAD = 0.62
export const frontOf = (wave, x0, w) => x0 + wave * (1 + SPREAD) * (w - x0)
const passed = (wave, u) => smooth((wave * (1 + SPREAD) - u) / SPREAD)

/** Camın yeri ve yüzleri. t: 0 küreye yakın (tam açık), 1 ışığa dayanmış (kapalı) */
export function glassOf(orb, gap, size, open, top, base) {
  const half = size * 0.56, near = Math.min(size * 0.95, gap * 0.46), far = gap - half - 4, x = orb.x + mix(far, near, open), y = Math.min(base - size * 0.62, Math.max(top + size * 0.6, orb.y - size * 0.06))
  return { x, y, size, half, near, far, inn: [x - half * 0.44, y + size * 0.06], out: (t) => { const q = mix(0.56, t, open); return [x + half * mix(0.2, 0.68, q), y + size * mix(-0.26, 0.32, q)] } }
}
/** Bantları çiz. p: { wave, open, glass, focus, hover, mid } → haftadaki noktalar */
export function paintSpectrum(s, { lanes, k }, { wave, open, glass, focus, hover, mid }) {
  const { g, w, at, x, y, base, orb, dark, c } = s, n = lanes[0].v.length, x0 = glass.x, front = frontOf(wave, x0, w), S0 = y(0) - y(1), FAN = 12, end = Math.min(w, front), wall = x(at + n - 0.5)
  const P = Float64Array.from({ length: n }, (_, i) => passed(wave, (x(at + i + 0.5) - x0) / (w - x0)) * open), xs = Array.from({ length: n }, (_, i) => x(at + i + 0.5)), lit = smooth(wave * 5), reach = (w - x0) * mix(0.16, 0.4, open)
  const dots = []
  // Camdan geçen beyaz ışık
  // Hâlesi camın eğik yüzünde biter: ışık cama vurduğu çizgide kesilir
  const [ix, iy] = glass.inn, R = glass.size * 0.17, halo = g.createLinearGradient(0, iy - R, 0, iy + R); for (const [t, a] of [[0, 0], [0.3, 0.12], [0.42, 0.42], [0.5, 0.85], [0.58, 0.42], [0.7, 0.12], [1, 0]]) halo.addColorStop(t, alpha(c.hi, a))
  g.save(); g.globalAlpha = lit; g.fillStyle = halo; g.beginPath(); g.moveTo(orb.x, iy - R); g.lineTo(ix + R * 0.5, iy - R); g.lineTo(ix - R * 0.5, iy + R); g.lineTo(orb.x, iy + R); g.fill()
  g.lineCap = "round"; for (const [lw, tone] of [[4.5, alpha(c.hi, 0.8)], [2, dark ? "#fffaf0" : c.core]]) { g.strokeStyle = tone; g.lineWidth = lw; g.beginPath(); g.moveTo(orb.x, orb.y); g.lineTo(ix, iy); g.stroke() }
  g.restore()
  lanes.forEach((l, q) => {
    const rank = 1 - q / (lanes.length - 1), [ex, ey] = glass.out(rank), tone = c[INK[l.key]], none = (l.up + l.dn) * k < 0.6, hand = l.key === "duzeltme" || none, quiet = (focus && focus !== l.key ? 0.16 : 1) * (hand && focus !== l.key ? 0.6 : 1), ground = l.key === "duzey"
    // Sütunlar: camın yüzünden ilk haftaya yelpaze, sonra haftalar
    const X = [], B = [], V = []
    // Işın camdan düz çıkar, kendi yoluna ilk haftalar boyunca yatar; kalınlık (veri) her yerde ölçeğinde kalır
    const bend = (px) => { const t = Math.min(1, (px - ex) / reach); return 1 - (1 - t) ** 2.3 }, home = (i) => mix(y(l.before[i]), l.y, P[i]), v0 = mix(S0, k, P[0]) * l.v[0]
    for (let z = 0; z < FAN; z++) { const t = z / FAN, px = ex + (xs[0] - ex) * t, e = bend(px); X.push(px)
      if (ground) { const top = mix(ey, home(0) - v0, 1 - (1 - t) ** 2), foot = mix(ey, home(0), 1 - (1 - t) ** 4); B.push(foot); V.push(foot - top) } else { B.push(mix(ey, home(0), e)); V.push(v0 * t ** 1.6) } }
    for (let i = 0; i < n; i++) { X.push(xs[i]); B.push(ground ? home(i) : mix(ey, home(i), bend(xs[i]))); V.push(mix(S0, k, P[i]) * l.v[i]) }
    const m = X.length, line = (f) => { const p = new Path2D(); p.moveTo(X[0], B[0] - V[0] * f); let px = X[0], py = B[0] - V[0] * f; for (let i = 1; i < m; i++) { const yy = B[i] - V[i] * f; p.quadraticCurveTo(px, py, (px + X[i]) / 2, (py + yy) / 2); px = X[i]; py = yy } p.lineTo(px, py); return p }
    const grade = (a, inn = 1) => { const gr = g.createLinearGradient(ex, 0, w, 0), span = w - ex || 1; for (let z = 0; z <= 12; z++) { const t = z / 12, px = ex + t * span; gr.addColorStop(t, alpha(tone, Math.max(0, a * mix(inn, 1, Math.min(1, t * 6)) * (wave >= 1 ? 1 : smooth((front - px) / 90))))) } return gr }
    g.save(); g.beginPath(); g.rect(ex, 0, Math.max(0, end - ex), base + 1); g.clip(); g.globalAlpha = quiet * lit
    if (dark && !ground) g.globalCompositeOperation = "lighter"
    // Gövde
    const body = new Path2D(), sweep = (f, idx) => { let [px, py] = [X[idx[0]], f(idx[0])]; body.lineTo(px, py); for (const i of idx.slice(1)) { body.quadraticCurveTo(px, py, (px + X[i]) / 2, (py + f(i)) / 2); px = X[i]; py = f(i) } body.lineTo(px, py) }, all = Array.from({ length: m }, (_, i) => i)
    body.moveTo(X[0], B[0]); sweep((i) => B[i] - V[i], all); sweep((i) => B[i], all.reverse()); body.closePath()
    if (ground) g.drawImage(light2d(w, s.h, (q2) => {
      // Zemin: mürekkebin devamı; dalganın ucunda ve sahnenin kenarında erir
      const gr = q2.createLinearGradient(0, l.y - Math.max(...V), 0, base); gr.addColorStop(0, alpha(tone, dark ? 0.17 : 0.14)); gr.addColorStop(1, alpha(tone, 0.012)); q2.fillStyle = gr; q2.fill(body)
      q2.globalCompositeOperation = "destination-in"; const soft2 = q2.createLinearGradient(end - (wave < 1 ? 130 : 60), 0, end, 0); soft2.addColorStop(0, "#000"); soft2.addColorStop(1, wave < 1 ? "transparent" : "rgba(0,0,0,.25)"); q2.fillStyle = soft2; q2.fillRect(0, 0, w, s.h)
    }), 0, 0, w, s.h)
    else { g.fillStyle = grade(dark ? 0.16 : 0.15, 1.6); g.fill(body) }
    // Teller: ince yerde sıklaşıp parlar, kalın yerde açılır (ışık korunur)
    const most = Math.max(...V.map(Math.abs)), count = Math.max(4, Math.min(26, Math.round(most / (ground ? 9 : 4.5))))
    g.lineWidth = 0.9; g.strokeStyle = grade(ground ? (dark ? 0.12 : 0.1) : dark ? 0.34 : 0.36)
    for (let j = 1; j < count; j++) { if (ground) g.globalAlpha = quiet * lit * mix(0.35, 1, j / count); g.stroke(line(j / count)) }
    g.globalAlpha = quiet * lit
    // Sıfır çizgisi ve parlayan kenar (hâle gölgeyle değil üst üste çizgiyle: dalga 60 karede aksın)
    if (!ground) { g.lineWidth = 1; g.strokeStyle = grade(0.55); g.stroke(line(0)) }
    const edge = line(1)
    if (!ground && !hand) { g.save(); g.lineJoin = "round"; for (const [lw, a] of focus === l.key ? [[22, 0.025], [18, 0.03], [14.5, 0.04], [11.5, 0.05], [9, 0.07], [6.6, 0.1], [4.6, 0.16], [3.2, 0.4]] : [[14, 0.014], [11.8, 0.018], [9.8, 0.024], [8, 0.032], [6.4, 0.05], [5, 0.08], [3.9, 0.13], [2.9, 0.35]]) { g.strokeStyle = grade(a * (dark ? 1.35 : 1)); g.lineWidth = lw; g.stroke(edge) } g.restore() }
    g.strokeStyle = grade(1); g.lineWidth = hand ? 1.1 : ground ? 1.6 : 1.9; g.stroke(edge)
    // Eski ışığın gümüş izi
    if (l.was) { const old = new Path2D(); for (let i = 0; i < n; i++) old[i ? "lineTo" : "moveTo"](xs[i], B[FAN + i] - mix(S0, k, P[i]) * l.was[i]); g.globalCompositeOperation = "source-over"; g.setLineDash([2, 4]); g.strokeStyle = c.ink3; g.lineWidth = 1.2; g.stroke(old) }
    g.restore()
    // Camın içinde ayrılmaya başlayan renk
    if (!ground) { g.save(); g.globalAlpha = quiet * lit * (dark ? 0.75 : 0.6); if (dark) g.globalCompositeOperation = "lighter"; const gr = g.createLinearGradient(glass.inn[0], 0, ex, 0); gr.addColorStop(0, alpha(tone, 0)); gr.addColorStop(1, alpha(tone, 0.95)); g.strokeStyle = gr; g.lineWidth = 2.6; g.beginPath(); g.moveTo(...glass.inn); g.lineTo(ex, ey); g.stroke(); g.restore() }
    // Işının vurduğu yer: adının yanında küçük parıltı
    if (!ground && wave >= 1) { const py = B[m - 1] - V[m - 1]; g.save(); g.globalAlpha = quiet; g.shadowColor = tone; g.shadowBlur = 12; g.fillStyle = tone; g.beginPath(); g.arc(wall, py, hand ? 1.8 : 3, 0, 7); g.fill(); g.restore() }
    if (hover != null) dots.push([xs[hover], B[FAN + hover] - V[FAN + hover], tone, l.key])
  })
  // Toplam: bantlar üst üsteyken üst kenarları bu çizgidir
  const together = 1 - open
  if (together > 0.02 && wave > 0.02) { const from = glass.out(0.5), p = new Path2D(`${curve([from, ...xs.map((px, i) => { const m = Math.min(1, (px - from[0]) / reach); return [px, mix(from[1], y(soft(mid, i)), 1 - (1 - m) ** 2.3)] })])}`); g.save(); g.beginPath(); g.rect(from[0], 0, end - from[0], base); g.clip(); g.globalAlpha = smooth(together * 1.6); g.shadowColor = alpha(c.hi, 0.9); g.shadowBlur = 14; g.strokeStyle = c.core; g.lineWidth = 2.4; g.lineJoin = "round"; g.stroke(p); g.restore() }
  if (dots.length) { stem(g, dots[0][0], Math.min(...dots.map((d) => d[1])) - 26, base, c.ink3); for (const [px, py, tone, key] of dots) { g.fillStyle = c.paper; g.strokeStyle = tone; g.lineWidth = 2; g.globalAlpha = focus && focus !== key ? 0.4 : 1; g.beginPath(); g.arc(px, py, 3.6, 0, 7); g.fill(); g.stroke(); g.globalAlpha = 1 } }
  return dots
}
