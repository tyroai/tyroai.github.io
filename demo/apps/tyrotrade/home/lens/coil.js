// Süre sarmalının çizimi (saf tuval). Bir tur = geminin izinli süresi. İlk tur mürekkep; süre dolunca tel içeri sarılır ve kızarır.
const TAU = Math.PI * 2
const TURN = 1 / 96 // çizim adımı

/** Sarmalın ölçüsü: turns en çok kaç tur görünecek */
export function spiral(size, turns) {
  const c = size / 2, R = c - 17, inner = size * 0.285
  const gap = Math.min(12, (R - inner) / Math.max(1, turns - 0.4))
  const r = (u) => R - gap * u
  const at = (u) => { const a = u * TAU - Math.PI / 2; return [c + r(u) * Math.cos(a), c + r(u) * Math.sin(a)] }
  return { c, R, gap, r, at, width: Math.min(7.5, gap * 0.66) }
}

const mix = (a, b, k) => a.map((v, i) => Math.round(v + (b[i] - v) * k))
const HOT = { light: [[240, 158, 28], [233, 88, 34], [196, 40, 40], [150, 20, 46]], dark: [[255, 190, 82], [255, 126, 66], [250, 84, 72], [214, 52, 76]] }
/** Kaç tur aştı → tel rengi. Uzadıkça daha sıcak. */
export function heat(over, dark, a = 1, on) {
  const list = HOT[dark ? "dark" : "light"], k = Math.min(2.999, Math.max(0, over) * 0.95), i = Math.floor(k)
  const c = mix(list[i], list[i + 1], k - i)
  return on ? `rgb(${mix(on, c, a).join(" ")})` : `rgb(${c.join(" ")} / ${a})`
}

function run(g, s, a, b, dx = 0, dy = 0) {
  g.beginPath()
  for (let u = a; ; u = Math.min(b, u + TURN)) { const [x, y] = s.at(u); if (u === a) g.moveTo(x + dx, y + dy); else g.lineTo(x + dx, y + dy); if (u >= b) break }
  g.stroke()
}
/** Renk tur boyunca değişsin diye kısa dilimler hâlinde çizer */
function graded(g, s, a, b, color, lap = 0) {
  const step = 1 / 16
  for (let u = a; u < b; u += step) { g.strokeStyle = color(u); run(g, s, Math.max(a, u - lap), Math.min(b, u + step)) }
}

/**
 * v: { past, plan, at, allowedDays, ghost } tur cinsinden. past: bugüne kadar, plan: planlanan son, ghost: denemeden önceki son.
 * ink: { ink, soft, line, light, hi, good } renkler
 */
export function drawCoil(g, size, v, ink, dark, grow = 1) {
  const s = spiral(size, Math.max(v.plan, v.ghost ?? 0, v.past)), w = s.width
  const past = v.past * grow, plan = Math.max(past, v.plan * grow), end1 = Math.min(1, plan)
  g.clearRect(0, 0, size, size)
  // Çerçeve: izinli her gün bir çizgi, tepede sınır
  const n = Math.max(1, v.allowedDays)
  for (let d = 0; d < n; d += n > 14 ? 1 : 0.25) {
    const a = (d / n) * TAU - Math.PI / 2, whole = Math.abs(d % 1) < 0.01, r0 = s.R + 8, r1 = r0 + (d === 0 ? 7 : whole ? 4.5 : 2)
    g.strokeStyle = d === 0 ? ink.ink : ink.line; g.lineWidth = d === 0 ? 2 : 1; g.lineCap = "round"
    g.beginPath(); g.moveTo(s.c + r0 * Math.cos(a), s.c + r0 * Math.sin(a)); g.lineTo(s.c + r1 * Math.cos(a), s.c + r1 * Math.sin(a)); g.stroke()
  }
  g.lineJoin = "round"; g.lineCap = "butt"
  // Denemeden önceki son: geri çekilen telin izi
  if (v.ghost > plan + 0.02) { g.setLineDash([1.5, 4]); g.lineWidth = 1.2; g.strokeStyle = ink.soft; run(g, s, plan, v.ghost); g.setLineDash([]) }
  // Artan süre: turun kapanmayan kısmı
  if (plan < 1) { g.setLineDash([1.5, 5]); g.lineCap = "round"; g.lineWidth = 2; g.strokeStyle = ink.good; run(g, s, Math.max(0, plan) + 0.015, 1); g.setLineDash([]); g.lineCap = "butt" }

  // Gelecek: içi boş ışık; aşan kısmı sönük kor
  if (end1 > past) {
    const a = Math.min(past, 1)
    g.globalAlpha = dark ? 0.3 : 0.34; g.strokeStyle = ink.hi; g.lineWidth = w + 3; run(g, s, a, end1)
    g.globalAlpha = 1; g.strokeStyle = ink.light; g.lineWidth = 1.8; run(g, s, a, end1)
  }
  if (plan > 1 && plan > past) {
    const a = Math.max(1, past)
    g.lineWidth = w; graded(g, s, a, plan, (u) => heat(u - 1, dark, dark ? 0.3 : 0.2, dark ? [18, 18, 23] : [255, 255, 255]), TURN / 2)
    for (const k of [-0.5, 0.5]) { const t = { ...s, at: (u) => { const q = u * TAU - Math.PI / 2, r = s.r(u) + k * w; return [s.c + r * Math.cos(q), s.c + r * Math.sin(q)] } }; g.lineWidth = 0.9; graded(g, t, a, plan, (u) => heat(u - 1, dark, 0.7, dark ? [18, 18, 23] : [255, 255, 255]), TURN / 2) }
  }
  // Gölge: tel kadranın üstünde durur
  if (past > 0) {
    g.save(); g.shadowColor = dark ? "rgb(0 0 0 / .8)" : "rgb(15 15 28 / .3)"; g.shadowBlur = 7; g.shadowOffsetX = 2; g.shadowOffsetY = 4
    g.strokeStyle = ink.ink; g.lineWidth = w - 1; run(g, s, 0, past); g.restore()
    const p1 = Math.min(1, past)
    g.lineWidth = w; g.strokeStyle = ink.ink; run(g, s, 0, p1)
    g.lineWidth = 1.1; g.strokeStyle = dark ? "rgb(255 255 255 / .55)" : "rgb(255 255 255 / .42)"; run(g, s, 0, p1, -0.9, -1.3)
  }
  // Yanan: dışta ışıma, ortada kor
  if (past > 1) {
    for (const [lw, a] of [[w * 3.4, 0.07], [w * 2.3, 0.1], [w * 1.5, 0.2]]) { g.lineWidth = lw; graded(g, s, 1, past, (u) => heat(u - 1, dark, a)) }
    g.lineWidth = w; graded(g, s, 1, past, (u) => heat(u - 1, dark), TURN / 2)
    g.lineWidth = w * 0.3; graded(g, s, 1, past, (u) => `rgb(255 ${Math.round(238 - Math.min(60, (u - 1) * 34))} ${Math.round(176 - Math.min(70, (u - 1) * 40))})`, TURN / 2)
  }
  return s
}
