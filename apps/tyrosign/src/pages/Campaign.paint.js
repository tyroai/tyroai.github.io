// Afiş duvarının ışığı: merdaneden geleceğe düşer. Bir de kesilmemiş şeritler: biten afişi hâlâ taşıyan imzalar.
// Eksenler: t zaman, q raylar; telefonda yer değiştirir (vert).
import { pal } from "../brand/index.js"
import { months } from "./Campaign.model.js"
import { alpha } from "./Team.paint.js"

const fit = (c, w, h) => {
  const dpr = Math.min(2, devicePixelRatio || 1), W = Math.round(w * dpr), H = Math.round(h * dpr)
  if (c.width !== W || c.height !== H) { c.width = W; c.height = H }
  const g = c.getContext("2d"); g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, w, h); return g
}
/** s: { w, h, vert, X(gün), a, b, t0, t1, c0, c1, base:[rayın tabanı] } */
export function paintWall(c, s, dark) {
  const { w, h, vert, X, a, b, c0, c1, base } = s, g = fit(c, w, h), css = getComputedStyle(c), v = (n) => css.getPropertyValue(n).trim(), hi = v("--ty-light-hi"), now = X(0), end = vert ? h : w
  const P = (t, q) => (vert ? [q, t] : [t, q]), seg = (t0, q0, t1, q1) => { g.beginPath(); g.moveTo(...P(t0, q0)); g.lineTo(...P(t1, q1)); g.stroke() }
  // Silindirin boyunca yanan ışık: dibinde yoğun, uzadıkça dağılır
  const far = Math.max(260, (end - now) * 0.92), f = g.createLinearGradient(...P(now, 0), ...P(now + far, 0))
  for (const [k, o] of [[0, dark ? 0.5 : 0.6], [0.06, dark ? 0.3 : 0.38], [0.24, dark ? 0.13 : 0.18], [1, 0]]) f.addColorStop(k, alpha(hi, o))
  g.save(); g.fillStyle = f; const r = P(now, vert ? 0 : c0 - 20), z = vert ? [w, far] : [far, c1 - c0 + 50]; g.fillRect(...r, ...z)
  // Işık iki uca doğru söner
  g.globalCompositeOperation = "destination-in"; const m = g.createLinearGradient(...P(0, vert ? -60 : c0 - 20), ...P(0, vert ? w + 60 : c1 + 30)), e = 0.2
  m.addColorStop(0, "rgba(0,0,0,0)"); m.addColorStop(e, "#000"); m.addColorStop(1 - e, "#000"); m.addColorStop(1, "rgba(0,0,0,0)"); g.fillStyle = m; g.fillRect(0, 0, w, h); g.restore()
  const o = P(now, vert ? c0 - 22 : c1 + 24), halo = g.createRadialGradient(...o, 4, ...o, 150); halo.addColorStop(0, alpha(hi, dark ? 0.55 : 0.6)); halo.addColorStop(1, alpha(hi, 0)); g.fillStyle = halo; g.fillRect(o[0] - 150, o[1] - 150, 300, 300)
  // Aylar kılcal, raylar oyuk: üstü gölge, altı parlama
  g.lineWidth = 1; g.strokeStyle = v("--ty-line")
  for (const x of months(a, b)) { const t = Math.round(X(x.k)) + 0.5; if (t > 4) seg(t, c0 - 14, t, c1 + 30) }
  for (const q0 of base) { const q = Math.round(q0) + 0.5; g.strokeStyle = dark ? "rgba(0,0,0,.7)" : "rgba(60,34,24,.26)"; seg(s.t0, q, end, q); g.strokeStyle = dark ? "rgba(255,255,255,.1)" : "rgba(255,255,255,.95)"; seg(s.t0, q + 1, end, q + 1) }
}
/** loose: [{ palette, endDay, people, q0, q1 }] kâğıt şeritler silindirin üstünden geçip geleceğe sarkar */
export function paintLoose(c, s, dark) {
  const { w, h, vert, X, loose } = s, g = fit(c, w, h), dpr = Math.min(2, devicePixelRatio || 1), at = (t, q) => (vert ? [q, t] : [t, q])
  for (const l of loose) {
    const p = pal(l.palette, dark), n = l.people.length, t0 = X(l.endDay + 1) - 3, tip = X(0) + Math.min(vert ? 30 : 50, Math.max(24, (X(1) - X(0)) * 5)), pitch = (l.q1 - l.q0) / n, half = Math.min(4.5, pitch * 0.3)
    for (let j = 0; j < n; j++) {
      const q = l.q0 + (j + 0.5) * pitch, t1 = tip - ((j * 37) % 23), wave = (t) => { const u = Math.max(0, (t - t0) / (t1 - t0)); return q + Math.sin(u * 4.6 + j * 1.9) * u * u * Math.min(7, pitch * 0.5) }
      const path = new Path2D(), pts = []; for (let t = t0; t < t1; t += 3) pts.push(t); pts.push(t1)
      pts.forEach((t, i) => path[i ? "lineTo" : "moveTo"](...at(t, wave(t) - half))); path.lineTo(...at(t1 - half, wave(t1))); pts.reverse().forEach((t) => path.lineTo(...at(t, wave(t) + half))); path.closePath()
      const f = g.createLinearGradient(...at(t0, 0), ...at(t1, 0)); f.addColorStop(0, p.accent); f.addColorStop(1, alpha(p.accent, 0.9))
      g.save(); g.shadowColor = "rgba(20,8,4,.5)"; g.shadowBlur = 5 * dpr; g.shadowOffsetX = 2 * dpr; g.shadowOffsetY = 3 * dpr; g.fillStyle = f; g.fill(path); g.restore()
      g.strokeStyle = "rgba(255,255,255,.55)"; g.lineWidth = 0.75; g.beginPath(); pts.reverse().forEach((t, i) => g[i ? "lineTo" : "moveTo"](...at(t, wave(t) - half + 0.5))); g.stroke()
    }
  }
}
