// Nakış: nesneler önce düz renkle boyanır, sonra her piksel bir ipliğe dönüşür. İplik parçanın açısında yatar, kenarda tırtıklı biter, ışığı sol üstten alır. İşlenmemiş yer kumaşta çizili kalıptır.
import { ink } from "../state/index.js"
import { motif, parts } from "./pattern.js"

const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t), css = (c, a = 1) => `rgb(${c.map(Math.round).join(" ")} / ${a})`
const THREAD = { w: [250, 247, 240], y: [243, 228, 198], a: [226, 194, 146], c: [196, 146, 92], b: [134, 88, 54], k: [44, 40, 54], e: [178, 184, 198], r: [232, 84, 66], s: [250, 190, 62], t: [204, 138, 34], g: [44, 142, 92], l: [142, 200, 92], m: [110, 190, 232], p: [248, 172, 186], q: [226, 116, 140] }
const dyes = new Map()
/** Projenin iplikleri ve kumaşı */
export function dye(pr, theme) {
  const key = `${pr}|${theme}`
  if (!dyes.has(key)) {
    const dark = theme === "dark", h = ink(pr, "light").rgb, dim = (c) => (dark ? mix(c, [18, 16, 26], 0.1) : c)
    dyes.set(key, { ...Object.fromEntries(Object.entries(THREAD).map(([k, c]) => [k, dim(c)])), z: dim(mix(h, [20, 14, 40], 0.1)), h: dim(mix(h, [255, 252, 246], 0.66)), d: dim(mix(h, [14, 10, 30], 0.52)), cloth: dark ? mix(h, [30, 30, 40], 0.84) : mix(h, [252, 250, 246], 0.9), line: dark ? mix(h, [205, 205, 222], 0.42) : mix(h, [90, 88, 110], 0.18) })
  }
  return dyes.get(key)
}
const board = (w, h) => { const c = document.createElement("canvas"); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return c }
const pen = (c) => c.getContext("2d", { willReadFrequently: true })
const RAND = Float32Array.from({ length: 1024 }, (_, i) => { const s = Math.sin(i * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s) })

/** Nesneyi çiz. put(g, parça) her parça için */
function place(g, name, x, y, size, put) { g.save(); g.translate(x - size / 2, y - size / 2); g.scale(size / 32, size / 32); for (const q of parts(name)) put(g, q); g.restore() }
const lay = (g, q) => { if (q.w) { g.lineWidth = q.w; g.lineCap = g.lineJoin = "round"; g.stroke(q.p) } else g.fill(q.p) }

/** items: [{ name, x, y, size }] · seams: dikey dikiş x'leri → işlenmiş kumaş. T iplik kalınlığı (piksel) · frame: { r, b } arma kenarı */
function embroider(W, H, items, D, T, { seams = [], rims = false, frame } = {}) {
  const A = board(W, H), B = board(W, H), a = pen(A), b = pen(B), deg = (v) => `rgb(${Math.round(v * 1.4)} 0 0)`
  a.fillStyle = css(D.z); a.fillRect(0, 0, W, H); b.fillStyle = deg(0); b.fillRect(0, 0, W, H)
  if (rims) for (const y of [H * 0.055, H * 0.945]) { a.strokeStyle = css(D.h); a.lineWidth = T * 1.15; a.setLineDash([T * 3.4, T * 2.2]); a.beginPath(); a.moveTo(T, y); a.lineTo(W, y); a.stroke(); a.setLineDash([]) }
  for (const x of seams) { a.strokeStyle = css(D.w); a.lineWidth = T * 1.3; a.setLineDash([T * 3, T * 1.8]); a.beginPath(); a.moveTo(x, T); a.lineTo(x, H); a.stroke(); a.setLineDash([]); b.strokeStyle = deg(90); b.lineWidth = T * 1.5; b.beginPath(); b.moveTo(x, 0); b.lineTo(x, H); b.stroke() }
  for (const q of items) {
    a.shadowColor = "rgb(8 4 24 / .5)"; a.shadowBlur = T * 1.5; a.shadowOffsetX = T * 0.3; a.shadowOffsetY = T * 0.75
    place(a, q.name, q.x, q.y, q.size, (g, k) => { g.fillStyle = g.strokeStyle = css(D[k.ink]); if (k.ink === "z") g.shadowColor = "transparent"; lay(g, k) })
    a.shadowColor = "transparent"
    place(b, q.name, q.x, q.y, q.size, (g, k) => { g.fillStyle = g.strokeStyle = deg(k.ink === "z" ? 0 : k.a || 4); lay(g, k) })
  }
  const src = a.getImageData(0, 0, A.width, A.height), px = src.data, an = b.getImageData(0, 0, A.width, A.height).data, out = a.createImageData(A.width, A.height), o = out.data, w = A.width, h = A.height
  const cos = new Float32Array(181), sin = new Float32Array(181)
  for (let i = 0; i <= 180; i++) { cos[i] = Math.cos((i * Math.PI) / 180); sin[i] = Math.sin((i * Math.PI) / 180) }
  const rim = D.d, fr = frame?.r ?? 0, fb = frame?.b ?? 0
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = (y * w + x) * 4
    let C = Math.min(180, Math.round(an[i] / 1.4)), c = cos[C], s = sin[C], col = px, ci = i, edge = false, alpha = 255
    if (frame) {
      // Arma kenarı: ilmekler kenara dik sarılır
      const nx = Math.max(fr, Math.min(w - fr, x + 0.5)), ny = Math.max(fr, Math.min(h - fr, y + 0.5)), dx = x + 0.5 - nx, dy = y + 0.5 - ny, d = Math.hypot(dx, dy)
      if (d > fr) { o[i + 3] = Math.max(0, 255 * (1 - (d - fr))); if (d > fr + 1) { o[i + 3] = 0; continue } alpha = o[i + 3] }
      const side = Math.min(x + 0.5, w - x - 0.5, y + 0.5, h - y - 0.5), corner = dx !== 0 && dy !== 0
      const depth = corner ? fr - d : side
      if (depth < fb) { edge = true; if (corner) { c = dx / (d || 1); s = dy / (d || 1) } else if (side === y + 0.5 || side === h - y - 0.5) { c = 0; s = 1 } else { c = 1; s = 0 } const t = depth / fb, q = corner ? Math.atan2(dy, dx) * fr * 0.8 : c ? y : x, f = q / T - Math.floor(q / T) - 0.5, l = (0.8 + 0.34 * (1 - 4 * f * f)) * (0.74 + 0.5 * Math.sin(Math.PI * Math.min(1, t * 0.92 + 0.06))); o[i] = Math.min(255, rim[0] * l + 10); o[i + 1] = Math.min(255, rim[1] * l + 10); o[i + 2] = Math.min(255, rim[2] * l + 12); o[i + 3] = alpha; continue }
    }
    let q = (y * c - x * s) / T, k = Math.floor(q), j = (RAND[(k * 7 + C) & 1023] - 0.5) * T * (C ? 0.95 : 1)
    const sx = Math.max(0, Math.min(w - 1, Math.round(x + j * c))), sy = Math.max(0, Math.min(h - 1, Math.round(y + j * s))), si = (sy * w + sx) * 4, C2 = Math.min(180, Math.round(an[si] / 1.4))
    ci = si
    if (C2 !== C) { C = C2; c = cos[C]; s = sin[C]; q = (y * c - x * s) / T; k = Math.floor(q) }
    const f = q - k - 0.5, S = C ? T * 7.5 : T * 5, p = (x * c + y * s) / S + (C ? RAND[(k * 13 + 5) & 1023] : (k & 1) * 0.5 + RAND[(k * 3) & 1023] * 0.12), t = p - Math.floor(p), near = Math.min(t, 1 - t) * S / T
    // Dolgu ipliği parlak, zemin ipliği mat
    let l = (C ? 0.84 : 0.8) + (C ? 0.3 : 0.26) * (1 - 4 * f * f) - f * 0.16
    if (near < 0.6) l *= 0.82 + 0.3 * near
    if (C) l *= 1.0 + 0.07 * Math.cos(((C - 45) * Math.PI) / 90) + 0.05 * Math.sin(Math.PI * t)
    l += (RAND[(k * 17 + C * 3) & 1023] - 0.5) * 0.07
    o[i] = Math.min(255, col[ci] * l); o[i + 1] = Math.min(255, col[ci + 1] * l); o[i + 2] = Math.min(255, col[ci + 2] * l); o[i + 3] = alpha
  }
  a.putImageData(out, 0, 0)
  return A
}
/** İşlenmemiş kumaş: ince bez dokusu ve çizilmiş kalıp */
function canvas(W, H, items, D, T, seams) {
  const A = board(W, H), g = pen(A)
  g.fillStyle = css(D.cloth); g.fillRect(0, 0, W, H)
  g.fillStyle = css(D.line, 0.1)
  for (let y = 0; y < H; y += T * 1.5) g.fillRect(0, y, W, Math.max(1, T * 0.35))
  for (let x = 0; x < W; x += T * 1.5) g.fillRect(x, 0, Math.max(1, T * 0.35), H)
  for (const x of seams) { g.strokeStyle = css(D.line, 0.45); g.lineWidth = Math.max(1, T * 0.5); g.setLineDash([T * 2, T * 2]); g.beginPath(); g.moveTo(x, 0); g.lineTo(x, H); g.stroke(); g.setLineDash([]) }
  for (const q of items) place(g, q.name, q.x, q.y, q.size, (c, k) => {
    const fine = 32 / q.size * Math.max(1.1, T * 0.5), tint = mix(D.cloth, D[k.ink], k.ink === "z" ? 0 : 0.2)
    if (k.w) { c.lineCap = c.lineJoin = "round"; c.strokeStyle = css(mix(D.cloth, D.line, 0.62)); c.lineWidth = k.w + fine; c.stroke(k.p); c.strokeStyle = css(tint); c.lineWidth = Math.max(0.2, k.w - fine); c.stroke(k.p) }
    else { c.fillStyle = css(tint); c.fill(k.p); c.strokeStyle = css(mix(D.cloth, D.line, 0.62)); c.lineWidth = fine; c.lineJoin = "round"; c.stroke(k.p) }
  })
  return A
}
/** Nesneler aşama aşama dizilir: dikişin üstüne gelmez, her aşama kendi ortasına oturur */
function row(pr, W, H, seams) {
  const names = motif(pr), size = H * (H > 60 ? 0.72 : 0.8), pitch = H * 1.06, out = [], cuts = [0, ...seams, W]
  for (let i = 1, n = 0; i < cuts.length; i++) {
    const a = cuts[i - 1], w = cuts[i] - a, m = Math.floor((w - H * 0.04) / pitch)
    for (let k = 0; k < m; k++) out.push({ name: names[n++ % names.length], x: a + (w * (k + 0.5)) / m, y: H / 2, size })
  }
  return out
}
const store = new Map()
const keep = (key, make) => { if (!store.has(key)) { if (store.size > 140) store.delete(store.keys().next().value); store.set(key, make()) } return store.get(key) }
/** Şerit (dar şeritte nesne yok, yalnız iplik: küçükken kalabalık eder): soldan `done` piksel işlenmiş, kalanı kalıp. seams: aşama sınırları (piksel) */
export const strip = (pr, theme, W, H, done, T, seams = []) => keep(["s", pr, theme, W, H, Math.round(done), T, seams.map(Math.round)].join("|"), () => {
  const D = dye(pr, theme), items = H > T * 24 ? row(pr, W, H, seams) : [], c = canvas(W, H, items, D, T, seams), g = c.getContext("2d")
  if (done < 1) return c
  const im = embroider(W, H, items, D, T, { seams, rims: H > T * 20 })
  // İşin ucu: her sıra başka yerde biter
  g.save(); g.beginPath()
  for (let y = 0, k = 0; y < H; y += T, k++) g.rect(0, y, done >= W ? W : Math.max(0, done - RAND[(k * 11) & 1023] * T * 3.2), T + 0.5)
  g.clip(); g.drawImage(im, 0, 0); g.restore()
  return c
})
/** Arma: projenin nesnesi tek başına, kenarı sarılı */
export const badge = (pr, theme, s, T) => keep(["a", pr, theme, s, T].join("|"), () => embroider(s, s, [{ name: motif(pr)[0], x: s / 2, y: s / 2, size: s * 0.76 }], dye(pr, theme), T, { frame: { r: s * 0.24, b: Math.max(2.4, s * 0.06) } }))
