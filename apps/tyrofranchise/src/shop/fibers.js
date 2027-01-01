// Işık telleri: her tel birkaç abone. Cam vitrinin boyu fiyat, eni abone; yani ön yüz cirodur. Kopuk tel = son yılda yenilemeyen pay.
// Fiyat çekilince teller uzar; paketi bırakacak aboneninki kopup dibe düşer. Işık yalnız denenen fiyatta ve TYRO'nun gördüğü payda.
const hash = (n) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x) }
const TAU = Math.PI * 2, LID = 7, WALL = 5

/** Paketin telleri: sıra = bayi sırası (aynı bayinin aboneleri yan yana), v = derinlik */
export function spin(live, breath, unit, seed) {
  const n = Math.max(6, Math.round(live / unit)), all = Math.ceil(n * 1.45), t = { n, all, u: new Float32Array(all), v: new Float32Array(all), lean: new Float32Array(all), len: new Float32Array(all), fall: new Float32Array(all), tilt: new Float32Array(all), order: [] }
  for (let i = 0; i < all; i++) {
    const a = hash(seed * 997 + i * 3.1), b = hash(seed * 631 + i * 7.7)
    t.u[i] = (i + 0.2 + a * 0.6) / n; t.v[i] = hash(seed + i * 5.3) ** 1.45; t.lean[i] = (b - 0.5) * 7; t.tilt[i] = (hash(i * 2.9 + seed) - 0.5) * 2.4
    t.len[i] = hash(seed * 13 + i * 11.3) < 1 - (breath ?? 1) ? 0.14 + hash(i * 17.7 + seed) * 0.6 : 1; t.fall[i] = i < n ? 0 : 1
  }
  t.order = [0, 1, 2].map((k) => Array.from({ length: all }, (_, i) => i).filter((i) => Math.min(2, Math.floor((1 - t.v[i]) * 3)) === k))
  return t
}
export const TONES = {
  light: { ink: "23,22,30", body: ["rgba(246,245,250,.72)", "rgba(203,199,218,.5)"], side: ["rgba(206,202,220,.72)", "rgba(132,126,156,.66)"], back: "rgba(52,46,76,.16)", rim: "rgba(44,38,70,.46)", shine: "rgba(255,255,255,.96)", wall: "rgba(92,84,126,", lid: ["rgba(255,255,255,.96)", "rgba(222,218,232,.92)"], lidEdge: ["#f4f3f8", "#aba6bd"], foot: ["rgba(232,229,240,.95)", "rgba(160,154,182,.9)"], cast: "rgba(24,20,44,.34)", near: 0.82, far: 0.2, root: 0.62, mirror: 0.34 },
  dark: { ink: "246,240,250", body: ["rgba(74,71,88,.34)", "rgba(20,19,26,.62)"], side: ["rgba(48,46,58,.8)", "rgba(12,11,16,.9)"], back: "rgba(255,255,255,.1)", rim: "rgba(255,255,255,.42)", shine: "rgba(255,255,255,.3)", wall: "rgba(190,182,220,", lid: ["rgba(122,118,140,.72)", "rgba(58,55,68,.8)"], lidEdge: ["#8d899e", "#2b2933"], foot: ["rgba(70,67,82,.95)", "rgba(20,19,25,.95)"], cast: "rgba(0,0,0,.8)", near: 0.98, far: 0.3, root: 0.2, mirror: 0.42 },
}
const poly = (g, pts) => { g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath() }
const down = (g, y0, y1, a, b) => { const q = g.createLinearGradient(0, y0, 0, y1); q.addColorStop(0, a); q.addColorStop(1, b); return q }

/**
 * b: { x, y, w, w0, h, dx, dy, t: spin(), room, thick (tel kalınlığı), lit 0-1 (deneme), on, rise 0-1, mark: [u0, u1]|null, dim, bend: [x, güç] }
 * tone: TONES · L: { core, hi, hot } "r,g,b" · dark
 */
export function paintVitrine(g, b, tone, L, dark) {
  const { x, y, w, h, dx, dy, t } = b, top = y - h
  // Gölge: ışık sol üstten; cam olduğu için ortası açık, kenarı koyu
  g.save(); g.shadowColor = tone.cast; g.shadowBlur = 26 * b.dpr; g.shadowOffsetX = 9000 * b.dpr; g.shadowOffsetY = 0; g.fillStyle = "#000"
  poly(g, [[x + 8 - 9000, y + 3], [x + w + 4 - 9000, y + 3], [x + w + dx + 26 - 9000, y - dy + 6], [x + dx - 9000, y - dy]]); g.fill(); g.restore()
  if (b.lit > 0.01 || dark || b.on) { // camdan masaya düşen ışık
    const s = dark ? 0.16 + b.lit * 0.5 + b.on * 0.16 : b.lit * 0.5 + b.on * 0.16, cx = x + w / 2 + dx, R = w * 0.5 + 60
    g.save(); g.translate(cx, y + 2); g.scale(1, 0.22); const q = g.createRadialGradient(0, 0, 0, 0, 0, R); q.addColorStop(0, `rgba(${L.hi},${s})`); q.addColorStop(1, `rgba(${L.hi},0)`); g.fillStyle = q; g.fillRect(-R, -R, R * 2, R * 2); g.restore()
  }
  // Arka duvar ve dip
  poly(g, [[x + dx, y - dy], [x + w + dx, y - dy], [x + w + dx, top - dy], [x + dx, top - dy]]); g.fillStyle = down(g, top, y, ...tone.body); g.fill()
  g.strokeStyle = tone.back; g.lineWidth = 1; g.beginPath(); g.moveTo(x, y - WALL); g.lineTo(x + dx, y - dy - WALL); g.lineTo(x + dx, top - dy); g.moveTo(x + dx, y - dy - WALL); g.lineTo(x + w + dx, y - dy - WALL); g.stroke()
  if (dark) { const gl = g.createLinearGradient(0, top, 0, y); gl.addColorStop(0, b.lit > 0.5 ? `rgba(${L.hi},.34)` : `rgba(${tone.ink},.24)`); gl.addColorStop(0.75, `rgba(${tone.ink},0)`); g.fillStyle = gl; g.fillRect(x + 2, top, w - 2, h) }
  strands(g, b, tone, L, dark)
  // Sağ duvar: teller kalın camın içinde soluklaşır
  poly(g, [[x + w, y], [x + w + dx, y - dy], [x + w + dx, top - dy], [x + w, top]]); g.globalAlpha = 0.72; g.fillStyle = down(g, top, y, ...tone.side); g.fill(); g.globalAlpha = 1
  // Ön cam: kenarda kırılma, çapraz parlama, kalın taban
  let q = g.createLinearGradient(x, 0, x + 12, 0); q.addColorStop(0, `${tone.wall}.34)`); q.addColorStop(0.35, `${tone.wall}.06)`); q.addColorStop(0.42, tone.shine); q.addColorStop(0.55, `${tone.wall}0)`); g.fillStyle = q; g.fillRect(x, top, 12, h)
  q = g.createLinearGradient(x + w - 10, 0, x + w, 0); q.addColorStop(0, `${tone.wall}0)`); q.addColorStop(1, `${tone.wall}.36)`); g.fillStyle = q; g.fillRect(x + w - 10, top, 10, h)
  g.save(); g.beginPath(); g.rect(x, top, w, h); g.clip()
  const a = Math.min(w * 0.34, 74), glare = g.createLinearGradient(x, top, x + a * 1.6, top + a * 0.5), gl = dark ? 0.1 : 0.62; glare.addColorStop(0, `rgba(255,255,255,${gl})`); glare.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = glare
  poly(g, [[x + 13, top], [x + 13 + a, top], [x + 13 + a - h * 0.16, y], [x + 13 - h * 0.16, y]]); g.fill(); g.restore()
  g.fillStyle = down(g, y - WALL, y, ...tone.foot); g.fillRect(x, y - WALL, w, WALL); g.fillStyle = tone.shine; g.globalAlpha = 0.7; g.fillRect(x, y - WALL, w, 1); g.globalAlpha = 1
  g.lineJoin = "round"; g.strokeStyle = b.on > 0.01 ? `rgba(${L.core},${0.4 + b.on * 0.6})` : tone.rim; g.lineWidth = 1 + b.on * 0.6
  g.beginPath(); g.moveTo(x, top); g.lineTo(x, y); g.lineTo(x + w, y); g.lineTo(x + w, top); g.moveTo(x + w, y); g.lineTo(x + w + dx, y - dy); g.lineTo(x + w + dx, top - dy); g.stroke()
  g.strokeStyle = tone.shine; g.globalAlpha = 0.9; g.beginPath(); g.moveTo(x + w - 1.2, top); g.lineTo(x + w - 1.2, y - 1); g.stroke(); g.globalAlpha = 1
  lid(g, b, tone, L, dark)
}
function strands(g, b, tone, L, dark) {
  const { x, y, w0, h, dx, dy, t } = b, inner = w0 - 10, H = h - WALL, ground = y - WALL
  g.lineCap = "round"
  for (let k = 0; k < 3; k++) {
    const near = tone.far + (tone.near - tone.far) * (k / 2) ** 1.3, width = [0.7, 0.85, 1.05][k] * b.thick, full = new Path2D(), weak = new Path2D(), hot = new Path2D(), dead = new Path2D()
    for (const i of t.order[k]) {
      const f = t.fall[i], bx = x + 5 + t.u[i] * inner + t.v[i] * (dx - 4), by = ground - t.v[i] * (dy - 2)
      if (f >= 0.995) { if (i < t.n) { const L2 = 5 + t.len[i] * 7; dead.moveTo(bx - L2 / 2, by - 1 + t.tilt[i]); dead.lineTo(bx + L2 / 2, by - 1 - t.tilt[i]) } continue }
      const grow = Math.max(0, Math.min(1, b.rise * 1.5 - t.u[i] * 0.3 - t.v[i] * 0.2)), len = H * t.len[i] * (1 - f) * grow; if (len < 1) continue
      const s = b.mark && t.u[i] >= b.mark[0] && t.u[i] < b.mark[1] ? hot : t.len[i] < 1 ? weak : full, near2 = b.bend ? (bx - b.bend[0]) / 26 : 9, push = b.bend && Math.abs(near2) < 2.4 ? Math.sign(near2 || 1) * Math.exp(-near2 * near2) * 5 * b.bend[1] : 0
      s.moveTo(bx, by); const bow = t.tilt[i] * 3.4; s.quadraticCurveTo(bx + bow + push * 2, push ? b.bend[2] : by - len * 0.5, bx + t.lean[i] * t.len[i], by - len)
    }
    const fade = b.dim ? 0.3 : 1, paint = (p, rgb, a, wide) => { g.lineWidth = wide; g.strokeStyle = down(g, y - h, y, `rgba(${rgb[0]},${a})`, `rgba(${rgb[1]},${a * tone.root})`); g.stroke(p) }
    const lit = b.lit, ink = [tone.ink, tone.ink]
    if (lit < 0.99) { paint(full, ink, near * fade * (1 - lit), width); paint(weak, ink, near * 0.36 * fade * (1 - lit), width) }
    if (lit > 0.01) { if (dark) g.globalCompositeOperation = "lighter"; paint(full, [dark ? L.hot : L.hi, L.core], Math.min(1, near * 1.05) * lit * fade, width * 1.15); paint(weak, [L.hi, L.core], near * 0.34 * lit * fade, width); g.globalCompositeOperation = "source-over" }
    if (b.mark) { g.save(); g.shadowColor = `rgba(${L.hi},.9)`; g.shadowBlur = 8 * b.dpr; paint(hot, [dark ? L.hot : L.hi, L.core], 1, width * 1.5); g.restore() }
    g.lineWidth = 1.1; g.strokeStyle = `rgba(${tone.ink},${near * 0.5})`; g.stroke(dead)
  }
}
/** Kapak: tuttuğun yer. Üstünde tellerin uçları parlar; TYRO'nun gördüğü pay kapaktan yukarı ışır. */
function lid(g, b, tone, L, dark) {
  const { x, y, w, w0, h, dx, dy, t, room } = b, o = 2, by = y - h, ty = by - LID
  poly(g, [[x - o, by], [x + w + o, by], [x + w + o, ty], [x - o, ty]]); g.fillStyle = down(g, ty, by, ...tone.lidEdge); g.fill()
  poly(g, [[x + w + o, by], [x + w + dx + o, by - dy], [x + w + dx + o, ty - dy], [x + w + o, ty]]); g.fillStyle = tone.lidEdge[1]; g.fill()
  poly(g, [[x - o, ty], [x + w + o, ty], [x + w + dx + o, ty - dy], [x + dx - o, ty - dy]]); const q = g.createLinearGradient(x, ty - dy, x + w, ty); q.addColorStop(0, tone.lid[0]); q.addColorStop(1, tone.lid[1]); g.fillStyle = q; g.fill()
  g.strokeStyle = tone.shine; g.lineWidth = 1; g.stroke(); g.strokeStyle = tone.rim; g.globalAlpha = 0.5; g.beginPath(); g.moveTo(x - o, by + 0.5); g.lineTo(x + w + o, by + 0.5); g.lineTo(x + w + dx + o, by - dy + 0.5); g.stroke(); g.globalAlpha = 1
  const ends = new Path2D(), hot = new Path2D(), rays = new Path2D(), inner = w0 - 10
  for (let i = 0; i < t.all; i++) {
    if (t.fall[i] > 0.02 || t.len[i] < 1 || b.rise * 1.5 - t.u[i] * 0.3 - t.v[i] * 0.2 < 1) continue
    const px = x + 5 + t.u[i] * inner + t.v[i] * (dx - 4) + t.lean[i], py = ty - 1 - t.v[i] * (dy - 2), m = b.mark && t.u[i] >= b.mark[0] && t.u[i] < b.mark[1]; (m ? hot : ends).rect(px - 0.7 * b.thick, py - 0.6 * b.thick, 1.4 * b.thick, 1.2 * b.thick)
    if (room > 2 && i % 2 === 0) { rays.moveTo(px, py); rays.lineTo(px + t.lean[i] * 0.5, py - room) }
  }
  if (room > 2) { // pay: kapaktan taşan ışık, ucunda ince bir çizgi
    const a = (dark ? 0.9 : 0.8) * b.rise, body = g.createLinearGradient(0, ty, 0, ty - room - dy * 0.5); body.addColorStop(0, `rgba(${L.hi},${0.55 * a})`); body.addColorStop(1, `rgba(${L.hi},0)`)
    if (dark) g.globalCompositeOperation = "lighter"
    poly(g, [[x, ty], [x + dx, ty - dy], [x + dx, ty - dy - room], [x + w + dx, ty - dy - room], [x + w + dx, ty - dy], [x + w, ty]]); g.fillStyle = body; g.fill()
    const r = g.createLinearGradient(0, ty, 0, ty - room - dy); r.addColorStop(0, `rgba(${dark ? L.hot : L.core},${0.7 * a})`); r.addColorStop(0.5, `rgba(${L.hi},${0.42 * a})`); r.addColorStop(1, `rgba(${L.hi},0)`); g.strokeStyle = r; g.lineWidth = 0.9; g.stroke(rays); g.globalCompositeOperation = "source-over"
    poly(g, [[x, ty - room], [x + w, ty - room], [x + w + dx, ty - dy - room], [x + dx, ty - dy - room]]); g.fillStyle = `rgba(${L.hi},${0.1 * a})`; g.fill(); g.strokeStyle = `rgba(${dark ? L.hi : L.core},${0.55 * a})`; g.lineWidth = 0.9; g.stroke()
  }
  g.fillStyle = b.lit > 0.5 ? `rgb(${dark ? L.hot : L.core})` : `rgba(${tone.ink},${dark ? 0.95 : 0.62})`; g.fill(ends)
  if (dark || b.lit > 0.5) { g.save(); g.shadowColor = `rgba(${b.lit > 0.5 ? L.hi : tone.ink},.9)`; g.shadowBlur = 5 * b.dpr; g.fill(ends); g.restore() }
  g.fillStyle = `rgb(${dark ? L.hot : L.core})`; g.fill(hot)
}
/** Cilalı masa: vitrinin altı sönerek yansır. tmp: aynı genişlikte boş tuval */
export function paintMirror(g, tmp, ground, w, high, dpr, alpha) {
  const q = tmp.getContext("2d"), H = Math.round(high * dpr); if (tmp.width !== g.canvas.width || tmp.height !== H) { tmp.width = g.canvas.width; tmp.height = H }
  q.globalCompositeOperation = "copy"; q.drawImage(g.canvas, 0, Math.round((ground - high) * dpr), g.canvas.width, H, 0, 0, g.canvas.width, H)
  q.globalCompositeOperation = "destination-in"; const m = q.createLinearGradient(0, 0, 0, H); m.addColorStop(0, "rgba(0,0,0,0)"); m.addColorStop(1, `rgba(0,0,0,${alpha})`); q.fillStyle = m; q.fillRect(0, 0, tmp.width, H); q.globalCompositeOperation = "source-over"
  g.save(); g.setTransform(1, 0, 0, -1, 0, Math.round(ground * dpr) + H); g.globalCompositeOperation = "destination-over"; g.drawImage(tmp, 0, 0); g.restore()
}
export const TOP = LID
