// Makara: kişinin önündeki 12 hafta. Cam tüp kapasite, sarılı iplik iş, açıkta kalan karanlık mil boş yer, kâğıt bant izin; camı aşan iplik kabarma.
import { rgbOf, ink } from "../state/index.js"

const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t)
const css = (c, a = 1) => `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${a})`
const smooth = (t) => t * t * (3 - 2 * t)
/** Tüpün yarıçapına göre yarıçaplar: mil, dolu iplik, en çok kabarma */
export const CORE = 0.2, WOUND = 0.93, MAX = 1.62
export const radius = (v) => (v <= 0.001 ? CORE : Math.min(MAX, v <= 1 ? CORE + 0.1 + (WOUND - CORE - 0.1) * v : WOUND + (v - 1) * 0.92 + 0.07))
/** Kişinin haftaları: [{ v, away, layers: [{ pr, pct, seg }] }] */
export const weeksOf = (D, p, n = 12) => Array.from({ length: n }, (_, w) => { const c = D.cell(p, w); return { v: c.v, away: c.away / c.base, over: c.over, room: c.room, layers: c.segs.map((x) => ({ pr: x.pr, pct: x.pct, seg: x.id })).sort((a, b) => (a.pr < b.pr ? -1 : 1)) } })
/** Haftanın içinde y oranına düşen katman (sarım sırası her hafta ters döner, aynı iplik kesilmez) */
export function layerAt(week, w, f) {
  const list = w % 2 ? [...week.layers].reverse() : week.layers, sum = list.reduce((s, x) => s + x.pct, 0)
  let z = 0
  for (const x of list) { z += x.pct / sum; if (f <= z) return x }
  return list.at(-1) ?? null
}
/**
 * o: { weeks, R (tüp yarıçapı), h (bir haftanın boyu), cx, top, theme, dpr, leaves: [{ y0, y1 }] hafta biriminde, glow: [a, b] aydınlanan boşluk | null, rv, feed: iplik yukarı gidiyor, spill: ışımanın varacağı en uzak yer }
 */
export function paintSpool(g, o) {
  const { weeks, R, h, cx, top, theme, dpr, rv = 1 } = o, dark = theme === "dark", n = weeks.length, H = n * h, W = Math.ceil(R * MAX * 2 + 6), hot = rgbOf("var(--ty-bad)"), hi = rgbOf("var(--ty-light-hi)"), light = rgbOf("var(--ty-light)"), shade = (a) => `rgba(12,8,32,${a})`
  const left = cx - R
  if (o.feed) { g.strokeStyle = css(ink(o.feed, theme).rgb, 0.85); g.lineWidth = 1.2; g.beginPath(); g.moveTo(cx, 0); g.lineTo(cx, top); g.stroke() }
  // Cam: arka yüz
  g.save(); g.shadowColor = shade(dark ? 0.7 : 0.16); g.shadowBlur = 12 * dpr; g.shadowOffsetX = 4 * dpr; g.shadowOffsetY = 8 * dpr
  const back = g.createLinearGradient(left, 0, cx + R, 0)
  if (dark) { back.addColorStop(0, "#1f1f29"); back.addColorStop(0.5, "#0b0b10"); back.addColorStop(1, "#191922") } else { back.addColorStop(0, "#dcdae6"); back.addColorStop(0.4, "#f5f4f9"); back.addColorStop(1, "#d0cedc") }
  g.fillStyle = back; g.beginPath(); g.roundRect(left, top, R * 2, H, Math.min(R, 7)); g.fill(); g.restore()
  // Aranan boşluk: milin çevresi ışıkla dolar
  if (o.glow) {
    const [a, b] = o.glow, y0 = top + a * h, y1 = top + (b + 1) * h
    g.save(); g.shadowColor = css(hi, dark ? 0.8 : 1); g.shadowBlur = 20 * dpr
    const l = g.createLinearGradient(left, 0, cx + R, 0); l.addColorStop(0, css(mix(light, hi, 0.55))); l.addColorStop(0.32, css(mix(hi, [255, 255, 255], dark ? 0.35 : 0.72))); l.addColorStop(1, css(mix(light, hi, 0.25)))
    g.fillStyle = l; g.beginPath(); g.roundRect(left + 0.5, y0 + 1, R * 2 - 1, y1 - y0 - 2, Math.min(R, 5)); g.fill(); g.restore()
  }
  // Mil: cilalı, karanlık
  const rc = Math.max(1.6, R * CORE), steel = g.createLinearGradient(cx - rc, 0, cx + rc, 0)
  steel.addColorStop(0, dark ? "#3c3c48" : "#4c4c58"); steel.addColorStop(0.3, dark ? "#7c7c8c" : "#8a8a98"); steel.addColorStop(0.55, "#1c1c24"); steel.addColorStop(1, "#050508")
  g.fillStyle = steel; g.fillRect(cx - rc, top, rc * 2, H)
  // Kabarma: aşan haftanın arkasındaki sıcaklık
  weeks.forEach((k, w) => {
    const on = rv < 1 ? smooth(Math.min(1, Math.max(0, rv * (n + 1.5) - w - 0.5))) : 1
    if (k.v <= 1.02 || !on) return
    const y = top + (w + 0.5) * h, s = Math.min(o.spill ?? 1e3, R * (1.5 + k.v)), q = g.createRadialGradient(cx, y, R * 0.5, cx, y, s), a = on * Math.min(1, 0.62 + (k.v - 1) * 0.7)
    q.addColorStop(0, css([255, 132, 78], a * (dark ? 0.78 : 0.5))); q.addColorStop(0.42, css([255, 92, 60], a * (dark ? 0.42 : 0.28))); q.addColorStop(1, css([255, 92, 60], 0))
    g.save(); if (dark) g.globalCompositeOperation = "lighter"; g.fillStyle = q; g.fillRect(cx - s, y - s, s * 2, s * 2); g.restore()
  })
  // İplik: her sarım ayrı gölgelenir
  const pw = Math.round(W * dpr), ph = Math.round(H * dpr), im = g.createImageData(pw, ph), px = im.data, mid = pw / 2, pitch = 1.7 * dpr, edge = Math.min(0.3, 5 / h), colors = new Map()
  const col = (pr) => { if (!colors.has(pr)) colors.set(pr, ink(pr, theme).rgb); return colors.get(pr) }
  const r = weeks.map((k) => (k.layers.length ? radius(k.v) : 0))
  for (let y = 0; y < ph * rv; y++) {
    const t = y / (h * dpr), w = Math.min(n - 1, t | 0), f = t - w, k = weeks[w]
    let rad = r[w]
    // Haftalar arasında omuz: iplik basamak yapmaz, kayar
    if (f < edge && w > 0) rad = r[w - 1] && r[w] ? r[w - 1] + (r[w] - r[w - 1]) * smooth(0.5 + f / edge / 2) : r[w] * smooth(Math.min(1, 0.35 + f / edge))
    else if (f > 1 - edge && w < n - 1) rad = r[w] && r[w + 1] ? r[w] + (r[w + 1] - r[w]) * smooth((f - 1 + edge) / edge / 2) : r[w] * smooth(Math.min(1, 0.35 + (1 - f) / edge))
    if (!rad || !k.layers.length) continue
    const turn = (y / pitch) | 0, rr = (rad * R - ((turn * 7919) % 5) * 0.11) * dpr, x0 = Math.max(0, Math.ceil(mid - rr)), x1 = Math.min(pw - 1, Math.floor(mid + rr))
    for (let x = x0; x <= x1; x++) {
      const u = (x - mid) / rr, lean = y + u * pitch * 0.9, fy = ((lean % pitch) + pitch) % pitch / pitch - 0.5, lay = layerAt(k, w, Math.min(0.999, Math.max(0, (lean / (h * dpr)) - w))), c = col(lay.pr)
      // Silindir: ışık sol üstten; tel tel parlama
      const nz = Math.sqrt(Math.max(0, 1 - u * u)), lam = Math.max(0, nz * 0.78 - u * 0.5), spec = Math.max(0, 1 - Math.abs(u + 0.42) * 4.2) ** 2 * 0.24
      let l = (0.42 + lam * 0.78) * (1.1 - fy * fy * 1.5 - fy * 0.24) + spec * (1 - Math.abs(fy))
      let q = c
      const out = Math.abs(x - mid) / dpr - R
      // Camı aşan iplik kendi renginde kalır; kenarı akkor olur
      if (out > 0 && k.v > 1.02) { const rim = Math.max(0, 1 - (rr - Math.abs(x - mid)) / (3.2 * dpr)); q = mix(c, hot, rim * 0.95); l = Math.max(l, 0.72 + rim * 0.42) }
      const i = (y * pw + x) * 4
      px[i] = Math.min(255, q[0] * l + spec * 60); px[i + 1] = Math.min(255, q[1] * l + spec * 60); px[i + 2] = Math.min(255, q[2] * l + spec * 60); px[i + 3] = 255
    }
  }
  const body = document.createElement("canvas"); body.width = pw; body.height = ph; body.getContext("2d").putImageData(im, 0, 0)
  g.save(); g.shadowColor = shade(0.45); g.shadowBlur = 4 * dpr; g.shadowOffsetX = 1.5 * dpr; g.shadowOffsetY = 2 * dpr; g.drawImage(body, cx - W / 2, top, W, H); g.restore()
  // İzin: makarayı saran kâğıt bant
  for (const l of o.leaves ?? []) {
    const y0 = top + Math.max(0, l.y0) * h, y1 = top + Math.min(n, l.y1) * h
    if (y1 <= y0 || rv < 1 && rv * n < l.y1) continue
    const q = g.createLinearGradient(left, 0, cx + R, 0)
    for (const [s, c] of dark ? [[0, "#8f8ba0"], [0.3, "#d8d4e4"], [1, "#5d5a6c"]] : [[0, "#e6e3ec"], [0.3, "#ffffff"], [1, "#c9c5d4"]]) q.addColorStop(s, c)
    g.save(); g.shadowColor = shade(0.35); g.shadowBlur = 5 * dpr; g.shadowOffsetY = 2 * dpr; g.fillStyle = q; g.beginPath(); g.rect(left - 0.5, y0, R * 2 + 1, y1 - y0); g.fill(); g.restore()
    g.save(); g.beginPath(); g.rect(left, y0, R * 2, y1 - y0); g.clip(); g.strokeStyle = dark ? "rgba(40,36,60,.28)" : "rgba(60,50,90,.16)"; g.lineWidth = 1; for (let x = left - (y1 - y0); x < cx + R; x += 5) { g.beginPath(); g.moveTo(x, y1); g.lineTo(x + (y1 - y0), y0); g.stroke() } g.restore()
  }
  // Cam: ön yüzdeki ışık
  g.save(); g.beginPath(); g.roundRect(left, top, R * 2, H, Math.min(R, 7)); g.clip()
  const s1 = g.createLinearGradient(left, 0, cx + R, 0), a = dark ? 0.5 : 0.85
  s1.addColorStop(0, `rgba(255,255,255,${a * 0.2})`); s1.addColorStop(0.07, `rgba(255,255,255,${a * 0.75})`); s1.addColorStop(0.15, `rgba(255,255,255,${a * 0.16})`); s1.addColorStop(0.3, "rgba(255,255,255,0)"); s1.addColorStop(0.9, "rgba(255,255,255,0)"); s1.addColorStop(0.96, `rgba(255,255,255,${a * 0.34})`); s1.addColorStop(1, "rgba(255,255,255,0)")
  g.globalAlpha = R < 9 ? 0.45 : 0.62; g.fillStyle = s1; g.fillRect(left, top, R * 2, H); g.restore()
  g.strokeStyle = dark ? "rgba(255,255,255,.17)" : "rgba(30,24,60,.34)"; g.lineWidth = 1; g.beginPath(); g.roundRect(left + 0.4, top + 0.4, R * 2 - 0.8, H - 0.8, Math.min(R, 7)); g.stroke()
  // Başlıklar
  for (const y of [top - 2, top + H - 2]) { const q = g.createLinearGradient(0, y, 0, y + 5); q.addColorStop(0, dark ? "#8a8a98" : "#70707e"); q.addColorStop(0.35, dark ? "#3c3c48" : "#22222b"); q.addColorStop(1, "#08080c"); g.fillStyle = q; g.beginPath(); g.roundRect(left - 2.5, y, R * 2 + 5, 4.5, 2.2); g.fill() }
}
