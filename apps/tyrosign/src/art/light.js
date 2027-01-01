// Işık aileleri: demet (küreden kırılan yedi ışık), halka (torna edilmiş ışık), takımyıldız (addaki her harf bir yıldız).
import { rgba } from "../brand/palettes.js"
import { DEG, letters, ok, orb, ramp, words } from "./util.js"

/** Işık sol üstten küreye girer, yedi kola ayrılır; kolların gücü addaki harflerden */
export function demet(c, r, p, w, h, seed, from) {
  const q = w / h, m = Math.min(w, h), R = m * (from?.r ?? (q > 2.4 ? 0.15 : 0.12)), x = w * (from?.x ?? (q > 2.4 ? 0.63 : q > 1.15 ? 0.33 : 0.3)), y = h * (from?.y ?? (q > 1.15 ? 0.44 : 0.32))
  const l = letters(seed), axis = (r.between(6, 26) - (from ? 14 : 0)) * DEG, fan = r.between(50, 70) * DEG, far = Math.hypot(w, h) * 1.05, tone = ramp(p.dark ? [p.second, ok(p.second, p.accent, 0.6), p.accent, ok(p.accent, "#ffffff", 0.3)] : [p.second, ok(p.second, "#ffffff", 0.2), ok(p.accent, "#ffffff", 0.35), p.accent, p.accent])
  let g = c.createRadialGradient(x, y, 0, x, y, far * 0.8)
  g.addColorStop(0, rgba(p.tint, 0.85)); g.addColorStop(0.4, rgba(p.tint, 0.32)); g.addColorStop(1, rgba(p.tint, 0)); c.fillStyle = g; c.fillRect(0, 0, w, h)
  c.globalCompositeOperation = p.dark ? "lighter" : "multiply"
  // gelen ışık: paralel, ince
  const back = axis + Math.PI + 12 * DEG
  for (let i = 0; i < 34; i++) { const o = r.gauss(0, 0.26) * R, X = x + Math.cos(back) * far - Math.sin(back) * o, Y = y + Math.sin(back) * far + Math.cos(back) * o; g = c.createLinearGradient(x, y, X, Y); g.addColorStop(0, rgba(p.accent, 0.5)); g.addColorStop(0.5, rgba(p.accent, 0)); c.strokeStyle = g; c.lineWidth = m * 0.0022; c.beginPath(); c.moveTo(x - Math.sin(back) * o, y + Math.cos(back) * o); c.lineTo(X, Y); c.stroke() }
  for (let i = 0; i < 7; i++) {
    const t = i / 6, col = tone(t), a = axis + (t - 0.5) * fan, v = l[i % l.length], sd = (1.7 + v * 2.8) * DEG, n = 30 + Math.round(v * 44), gx = x + Math.cos(a) * far, gy = y + Math.sin(a) * far, ex = axis + (t - 0.5) * 118 * DEG
    const X0 = x + Math.cos(ex) * R * 0.9, Y0 = y + Math.sin(ex) * R * 0.9 // her kol kürenin kendi noktasından çıkar
    g = c.createLinearGradient(X0, Y0, gx, gy); g.addColorStop(0, rgba(col, p.dark ? 0.5 : 0.62)); g.addColorStop(0.3, rgba(col, 0.26)); g.addColorStop(1, rgba(col, 0.03))
    c.fillStyle = g; c.beginPath(); c.moveTo(X0, Y0); c.lineTo(x + Math.cos(a - sd * 1.9) * far, y + Math.sin(a - sd * 1.9) * far); c.lineTo(x + Math.cos(a + sd * 1.9) * far, y + Math.sin(a + sd * 1.9) * far); c.fill()
    for (let k = 0; k < n; k++) {
      const u = a + r.gauss(0, sd), bow = r.gauss(0, 0.6) * sd, X = x + Math.cos(u) * far, Y = y + Math.sin(u) * far, o = ex + r.gauss(0, 5) * DEG
      g = c.createLinearGradient(X0, Y0, X, Y); g.addColorStop(0, rgba(col, 0.2)); g.addColorStop(0.14, rgba(col, 0.5)); g.addColorStop(1, rgba(col, 0.06))
      c.strokeStyle = g; c.lineWidth = m * r.between(0.0009, 0.003); c.beginPath(); c.moveTo(x + Math.cos(o) * R * 0.94, y + Math.sin(o) * R * 0.94); c.quadraticCurveTo(x + Math.cos(u + bow) * far * 0.4, y + Math.sin(u + bow) * far * 0.4, X, Y); c.stroke()
    }
  }
  c.globalCompositeOperation = "source-over"
  orb(c, x, y, R, p, { from: axis })
}

/** Tornadan çıkmış halkalar: kalınlıkları addaki harfler, parlaması ışığın yönü */
export function halka(c, r, p, w, h, seed) {
  const q = w / h, l = letters(seed), big = q > 2.4 ? h * 1.05 : q > 1.15 ? h * 0.86 : Math.min(w, h) * 0.74, x = w * (q > 2.4 ? 0.72 : q > 1.15 ? 0.66 : 0.62), y = h * (q > 2.4 ? 0.62 : q > 1.15 ? 0.58 : 0.44)
  const cols = r.shuffle([p.accent, p.second, ok(p.accent, p.ink, 0.4), p.tint]), turn = r.between(0, 360) * DEG
  const n = Math.max(7, Math.min(11, l.length)), th = Array.from({ length: n }, (_, i) => 0.35 + l[i % l.length]), sum = th.reduce((a, b) => a + b, 0)
  let g = c.createRadialGradient(x + big * 0.12, y + big * 0.2, big * 0.6, x + big * 0.12, y + big * 0.2, big * 1.3); g.addColorStop(0, rgba(p.dark ? "#000000" : p.ink, 0.34)); g.addColorStop(1, rgba(p.ink, 0)); c.fillStyle = g; c.fillRect(0, 0, w, h)
  let R = big
  for (let i = 0; i < n; i++) {
    const inner = i === n - 1 ? 0 : R - (big * 0.84 * th[i]) / sum, col = i % 5 === 3 ? p.ground : cols[i % 4], hi = ok(col, "#ffffff", p.dark ? 0.3 : 0.5), lo = ok(col, p.dark ? "#000000" : p.ink, p.dark ? 0.5 : 0.34), a0 = turn + i * 0.5
    g = c.createConicGradient(a0, x, y)
    ;[[0, lo], [0.1, col], [0.2, hi], [0.27, col], [0.42, lo], [0.55, col], [0.68, hi], [0.76, col], [1, lo]].forEach(([s, k]) => g.addColorStop(s, k))
    c.fillStyle = g; c.beginPath(); c.arc(x, y, R, 0, 7); c.fill()
    // torna izi
    c.strokeStyle = rgba(p.dark ? "#ffffff" : p.ink, 0.07); c.lineWidth = big * 0.0016
    for (let s = R - big * 0.01; s > inner; s -= big * 0.0105) { c.beginPath(); c.arc(x, y, s, 0, 7); c.stroke() }
    c.strokeStyle = rgba("#ffffff", p.dark ? 0.22 : 0.5); c.lineWidth = big * 0.004; c.beginPath(); c.arc(x, y, R - big * 0.002, 0, 7); c.stroke()
    // içteki halkanın oturduğu yuva
    if (inner) { g = c.createRadialGradient(x, y, inner * 0.96, x, y, inner + big * 0.045); g.addColorStop(0, rgba(p.dark ? "#000000" : p.ink, 0.6)); g.addColorStop(1, rgba(p.ink, 0)); c.fillStyle = g; c.beginPath(); c.arc(x, y, inner + big * 0.045, 0, 7); c.fill() }
    R = inner - big * 0.004
  }
  orb(c, x, y, big * 0.115, p, { from: 40 * DEG })
}

/** Akşamdan geceye: gök koyuldukça yıldızlar belirir. Addaki her harf bir yıldız, her kelime bir takımyıldız */
export function takimyildiz(c, r, p, w, h, seed) {
  const m = Math.min(w, h), q = w / h, D = Math.hypot(w, h), a = (q > 2.4 ? 12 : q > 1.15 ? 34 : 48) * DEG, night = p.dark ? "#000000" : p.ink, sky = p.dark ? [p.ground, ok(p.ground, p.tint, 0.7), p.tint, ok(p.tint, p.accent, 0.34), ok(p.tint, "#000000", 0.35), ok(p.ground, "#000000", 0.4)] : [p.ground, ok(p.ground, p.tint, 0.4), p.tint, ok(p.tint, p.accent, 0.66), ok(p.accent, p.ink, 0.5), p.ink, p.ink]
  const ux = Math.cos(a), uy = Math.sin(a), len = w * ux + h * uy, depth = (x, y) => (x * ux + y * uy) / len, tone = ramp(sky)
  let g = c.createLinearGradient(0, 0, ux * len, uy * len); for (let i = 0; i <= 20; i++) g.addColorStop(i / 20, tone(i / 20)); c.fillStyle = g; c.fillRect(0, 0, w, h)
  const seen = (x, y) => Math.min(1, Math.max(0, (depth(x, y) - (p.dark ? 0.1 : 0.42)) / 0.3))
  // atlas ağı: kutup ekranın dışında, çizgiler gecede görünür
  const px = w * r.between(0.7, 0.86), py = -h * r.between(0.3, 0.6)
  g = c.createLinearGradient(0, 0, ux * len, uy * len); g.addColorStop(p.dark ? 0.05 : 0.4, rgba("#ffffff", 0)); g.addColorStop(0.8, rgba("#ffffff", 0.17)); c.strokeStyle = g; c.lineWidth = m * 0.0013
  for (let k = 2; k < 24; k++) { c.beginPath(); c.arc(px, py, k * m * 0.17, 0, 7); c.stroke() }
  for (let k = 0; k < 36; k++) { const z = k * 10 * DEG; c.beginPath(); c.moveTo(px + Math.cos(z) * m * 0.34, py + Math.sin(z) * m * 0.34); c.lineTo(px + Math.cos(z) * D * 2, py + Math.sin(z) * D * 2); c.stroke() }
  // saman yolu
  const z = r.between(-62, -40) * DEG, cx = w * 0.8, cy = h * 0.55, hue = [p.second, p.tint, p.accent]
  c.globalCompositeOperation = "screen"
  for (let k = 0; k < 9; k++) { const u = (k / 8 - 0.5) * D * 0.9, X = cx + Math.cos(z) * u + r.gauss(0, 0.03) * m, Y = cy + Math.sin(z) * u, R = m * r.between(0.16, 0.34); g = c.createRadialGradient(X, Y, 0, X, Y, R); g.addColorStop(0, rgba(hue[k % 3], (k % 3 ? 0.2 : 0.11) * seen(X, Y))); g.addColorStop(1, rgba(hue[k % 3], 0)); c.fillStyle = g; c.fillRect(X - R, Y - R, 2 * R, 2 * R) }
  const spark = (X, Y, s, col, al) => { const G = c.createRadialGradient(X, Y, 0, X, Y, s * 5); G.addColorStop(0, rgba(col, 0.8 * al)); G.addColorStop(0.25, rgba(col, 0.22 * al)); G.addColorStop(1, rgba(col, 0)); c.fillStyle = G; c.beginPath(); c.arc(X, Y, s * 5, 0, 7); c.fill(); c.fillStyle = rgba("#ffffff", al); c.beginPath(); c.arc(X, Y, s, 0, 7); c.fill() }
  const flare = (X, Y, s, col, al) => { for (const [dx, dy] of [[1, 0], [0, 1]]) { const G = c.createLinearGradient(X - dx * s, Y - dy * s, X + dx * s, Y + dy * s); G.addColorStop(0, rgba(col, 0)); G.addColorStop(0.5, rgba("#ffffff", al)); G.addColorStop(1, rgba(col, 0)); c.fillStyle = G; const k = s * 0.022; c.fillRect(X - (dx ? s : k), Y - (dy ? s : k), dx ? 2 * s : 2 * k, dy ? 2 * s : 2 * k) } }
  const n = Math.round(1500 * Math.sqrt(q))
  for (let k = 0; k < n; k++) { const band = k % 3, u = (r() - 0.5) * D * 1.1, v = r.gauss(0, 0.13) * m, X = band ? cx + Math.cos(z) * u - Math.sin(z) * v : r() * w, Y = band ? cy + Math.sin(z) * u + Math.cos(z) * v : r() * h, al = seen(X, Y) * r.between(0.25, 0.95), t = r(); if (al > 0.03) { c.fillStyle = rgba(k % 23 ? "#ffffff" : p.second, al); c.beginPath(); c.arc(X, Y, m * (0.0009 + 0.0034 * t ** 7), 0, 7); c.fill() } }
  // addan gelen takımyıldızlar
  const w2 = words(seed); if (!w2.length) w2.push(letters(seed))
  w2.forEach((l, wi) => {
    const box = q > 2.4 ? [0.6 + wi * 0.2, 0.16, 0.17, 0.62] : q > 1.15 ? [0.6 - wi * 0.12, 0.14 + wi * 0.42, 0.34, 0.34] : [0.5 - wi * 0.14, 0.34 + wi * 0.32, 0.42, 0.26]
    const pts = l.map((v, i) => { const t = l.length > 1 ? i / (l.length - 1) : 0.5; return [(box[0] + box[2] * (t + (v - 0.5) * 0.12)) * w, (box[1] + box[3] * (0.5 + (v - 0.5) * 1.1 * (i % 2 ? 1 : -1))) * h, v] })
    c.strokeStyle = rgba("#ffffff", 0.55); c.lineWidth = m * 0.0018
    pts.slice(1).forEach(([X, Y], i) => { const [x, y] = pts[i], d = Math.hypot(X - x, Y - y), e = Math.min(0.3, (m * 0.024) / d); c.beginPath(); c.moveTo(x + (X - x) * e, y + (Y - y) * e); c.lineTo(X - (X - x) * e, Y - (Y - y) * e); c.stroke() })
    pts.forEach(([X, Y, v], i) => { const s = m * (0.0042 + 0.0068 * v), col = i ? p.accent : p.second, al = 0.55 + 0.45 * seen(X, Y); if (!p.dark && seen(X, Y) < 0.35) { c.globalCompositeOperation = "source-over"; c.fillStyle = rgba(night, 0.8); c.beginPath(); c.arc(X, Y, s, 0, 7); c.fill(); c.globalCompositeOperation = "screen" } else { spark(X, Y, i ? s : s * 1.5, col, al); if (!i || v > 0.6) flare(X, Y, s * (i ? 9 : 15), col, 0.85 * al) } })
  })
  c.globalCompositeOperation = "source-over"
}
