// Asılı kilimin boyanışı: ip, çubuk, dokunmuş kumaş, boştaki çözgü ve uçlarındaki tahmin düğümleri. Yatay (telefon) için aynı çizim eksen değiştirerek kullanılır.
import { cloth, dye } from "./weave.js"

const rgb = (c, a = 1) => `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${a})`
const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t)
/** Kilimin çevresinde gölge ve çubuk payı */
export const PAD = 22

/** Çubuk: ışığı üstten alan ince silindir */
function rod(g, x0, x1, y, t, dark) {
  g.save()
  g.shadowColor = `rgba(10,8,24,${dark ? 0.8 : 0.3})`; g.shadowBlur = 5; g.shadowOffsetX = 2; g.shadowOffsetY = 4
  const l = g.createLinearGradient(0, y - t / 2, 0, y + t / 2)
  l.addColorStop(0, dark ? "#8d8d9c" : "#6d6d7a"); l.addColorStop(0.3, dark ? "#4a4a57" : "#23232c"); l.addColorStop(1, dark ? "#1c1c24" : "#07070b")
  g.fillStyle = l; g.beginPath(); g.roundRect(x0, y - t / 2, x1 - x0, t, t / 2); g.fill(); g.restore()
}
/**
 * o: { id, theme, w (en), top, edge, end (px, zaman ekseni), now, marks: [{ y, slips }], threads: [{ y, late }], gap: [y0, y1, pay] | null, state,
 *      off: sürüklenen pay (px), rv: açılış 0..1, sway, touch: { x, y, on }, light: [r,g,b], cell, dpr, cords, tag: etiketin { w, h } boyu }
 */
export function paintKilim(g, o) {
  const { id, theme, w, top, edge, state, off = 0, rv = 1, dpr } = o, dark = theme === "dark", dyes = dye(id, theme), x0 = PAD, x1 = PAD + w
  const shift = state === "sirada" ? off : 0, y0 = top + shift, done = state === "bitti", full = done ? o.end : o.end
  // Asma ipleri
  g.lineWidth = 1; g.strokeStyle = dark ? "rgba(255,255,255,.2)" : "rgba(40,34,60,.26)"
  for (const x of w > 44 ? [x0 + 5, x1 - 5] : [x0 + w / 2]) {
    // İp etiketin arkasından geçer: yazının olduğu yerde görünmez
    const cut = o.tag && Math.abs(x - x0 - w / 2) < o.tag.w / 2 + 2 ? [y0 - 9 - o.tag.h - 2, y0 - 8] : [y0, y0]
    g.beginPath(); g.moveTo(x, o.cords ?? 0); g.lineTo(x, cut[0]); g.moveTo(x, cut[1]); g.lineTo(x, y0); g.stroke()
  }
  // Çözgü: bugünden sona giden boş iplikler
  const ty = Math.max(y0 + 2, y0 + 2 + (edge + shift - y0 - 2) * Math.min(1, rv * 1.35)), fall = Math.max(0, Math.min(1, (rv - 0.35) / 0.65))
  if (!done && o.threads.length) {
    const n = o.threads.length, step = (w - 4) / n, tint = mix(dark ? [150, 144, 158] : [168, 156, 146], dyes[0], 0.42), late = o.light, end = o.end + off
    // Bugüne yakın çözgü kürenin ışığını alır, uzaklaştıkça karanlığa iner
    const sunlit = g.createLinearGradient(0, o.sun + off, 0, o.sun + off + 260)
    sunlit.addColorStop(0, rgb(mix(tint, dark ? [236, 228, 255] : o.light, dark ? 0.62 : 0.3), 0.95)); sunlit.addColorStop(0.5, rgb(mix(tint, dark ? [214, 204, 255] : o.light, dark ? 0.2 : 0.08), dark ? 0.72 : 0.88)); sunlit.addColorStop(1, rgb(tint, dark ? 0.56 : 0.84))
    g.lineCap = "round"
    // İpliklerin duvardaki gölgesi: bir bütün olarak
    g.save(); g.globalAlpha = dark ? 0.5 : 0.1; g.fillStyle = "#0d0820"; g.filter = `blur(${3 * dpr}px)`; g.fillRect(x0 + 5, ty + 6, w - 4, Math.max(0, (end - ty) * fall)); g.restore()
    for (let i = 0; i < n; i++) {
      const t = o.threads[i], bx = x0 + 2 + (i + 0.5) * step, stop = ty + (t.y + off - ty) * fall, len = Math.max(1, stop - ty)
      const at = (y) => { let dx = (o.sway ?? 0) * ((y - ty) / len) ** 1.7 * (0.7 + ((i * 37) % 10) / 16); const q = o.touch; if (q?.on) { const u = bx - q.x, v = y - q.y; dx += (u < 0 ? -1 : 1) * 7 * q.on * Math.exp(-(u * u) / 170) * Math.exp(-(v * v) / 1500) } return bx + dx }
      const missing = o.gap && i / n < o.gap[2], cut = Math.min(stop, end)
      const line = (a, b) => { const k = 6; g.beginPath(); g.moveTo(at(a), a); for (let j = 1; j <= k; j++) { const y = a + ((b - a) * j) / k; g.lineTo(at(y), y) } g.stroke() }
      g.lineWidth = 1.15; g.strokeStyle = sunlit
      if (missing) { g.save(); const a = Math.max(ty, o.gap[0] + off), b = Math.min(cut, o.gap[1] + off); line(ty, a); g.setLineDash([1.2, 5]); g.globalAlpha = 0.6; line(a, b); g.setLineDash([]); g.globalAlpha = 1; if (b < cut) line(b, cut); g.restore() } else line(ty, cut)
      // Sözü aşan uç: ışık
      if (t.late && fall === 1) {
        g.save(); if (dark) g.globalCompositeOperation = "lighter"
        g.strokeStyle = rgb(late, 0.3); g.lineWidth = 4; line(end, stop); g.strokeStyle = rgb(late, 1); g.lineWidth = 1.3; line(end, stop)
        g.fillStyle = rgb(late, 1); g.beginPath(); g.arc(at(stop), stop + 1, 1.9, 0, 7); g.fill(); g.restore()
      } else { g.fillStyle = rgb(mix(tint, dark ? [255, 255, 255] : [20, 10, 30], 0.3)); g.beginPath(); g.arc(at(stop), stop + 0.6, 1.35, 0, 7); g.fill() }
    }
    // Gelecek taşlar: çözgüye bağlanmış renkli ip; her kayma bir ip daha
    if (fall > 0.6) for (const m of o.marks.slice(0, -1)) {
      const y = m.y + off
      if (y < ty + 3) continue
      for (let q = 0; q <= m.slips; q++) { g.save(); g.globalAlpha = (fall - 0.6) / 0.4; g.strokeStyle = rgb(dyes[0]); g.lineWidth = 2; g.setLineDash([step * 1.0, step * 1.0]); g.lineCap = "butt"; g.beginPath(); g.moveTo(x0 + 1.5, y + q * 4); g.lineTo(x1 - 1.5, y + q * 4); g.stroke(); g.restore() }
    }
    // Söz: ipliklerin yetişmesi gereken çizgi
    if (fall === 1) rod(g, x0 - 7, x1 + 7, end, 2.4, dark)
  }
  // Dokunmuş kumaş
  if (ty > y0 + 4 && state !== "sirada") {
    const h = Math.round((edge - y0 - 2) * dpr), im = cloth(id, theme, Math.round(w * dpr), h, o.cell * dpr, o.marks.filter((m) => !m.last || done).map((m) => ({ y: Math.round((m.y - y0 - 2) / o.cell), slips: m.slips })), !done, Math.round((full - y0 - 2) * dpr)), show = Math.min(1, (ty - y0 - 2) / (edge - y0 - 2))
    g.save(); g.shadowColor = `rgba(12,6,34,${dark ? 0.75 : 0.34})`; g.shadowBlur = 15 * dpr; g.shadowOffsetX = 5 * dpr; g.shadowOffsetY = 9 * dpr
    g.drawImage(im, 0, 0, im.width, im.height * show, x0, y0 + 2, w, (edge - y0 - 2) * show); g.restore()
    if (done && show === 1) { // bitmiş kilimin düğümlü püskülü
      g.strokeStyle = rgb(dyes[3]); g.lineWidth = 1.6; for (let x = x0 + 3; x < x1 - 1; x += 5) { g.strokeStyle = rgb(dark ? dyes[3] : mix(dyes[3], dyes[4], 0.5)); g.beginPath(); g.moveTo(x, edge); g.lineTo(x + ((x * 7) % 3) - 1, edge + 9); g.stroke() } }
  }
  rod(g, x0 - 7, x1 + 7, y0, 5, dark)
}
