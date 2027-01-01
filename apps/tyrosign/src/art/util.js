// Sanat ailelerinin ortak eli: algısal renk geçişi, addan gelen ölçüler, küre, kâğıt greni.
import { rgba } from "../brand/palettes.js"

const lin = (v) => { v /= 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4 }
const gam = (v) => Math.round(255 * Math.min(1, Math.max(0, v <= 0.0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - 0.055)))
const labs = new Map()
const lab = (h) => {
  if (!labs.has(h)) { const [r, g, b] = [1, 3, 5].map((i) => lin(parseInt(h.slice(i, i + 2), 16))), l = Math.cbrt(0.4122 * r + 0.5363 * g + 0.0514 * b), m = Math.cbrt(0.2119 * r + 0.6807 * g + 0.1074 * b), s = Math.cbrt(0.0883 * r + 0.2817 * g + 0.63 * b); labs.set(h, [0.2105 * l + 0.7936 * m - 0.0041 * s, 1.978 * l - 2.4286 * m + 0.4506 * s, 0.0259 * l + 0.7828 * m - 0.8087 * s]) }
  return labs.get(h)
}
/** Algısal karışım (OKLab) → [r, g, b] */
export function okRgb(a, b, t) {
  const x = lab(a), y = lab(b), L = x[0] + (y[0] - x[0]) * t, A = x[1] + (y[1] - x[1]) * t, B = x[2] + (y[2] - x[2]) * t
  const l = (L + 0.3963 * A + 0.2158 * B) ** 3, m = (L - 0.1056 * A - 0.0639 * B) ** 3, s = (L - 0.0895 * A - 1.2915 * B) ** 3
  return [gam(4.0767 * l - 3.3077 * m + 0.231 * s), gam(-1.2685 * l + 2.6098 * m - 0.3413 * s), gam(-0.0042 * l - 0.7034 * m + 1.7076 * s)]
}
export const ok = (a, b, t) => `#${okRgb(a, b, t).map((v) => v.toString(16).padStart(2, "0")).join("")}`
/** Duraklardan sürekli renk: ramp(["#..","#.."])(0..1) → onaltılık */
export const ramp = (stops) => (t) => { const x = Math.min(0.9999, Math.max(0, t)) * (stops.length - 1), i = Math.floor(x); return ok(stops[i], stops[i + 1], x - i) }
/** Addaki her harf 0..1 bir sayı: şeridin eni, halkanın kalınlığı, yıldızın yeri hep addan gelir */
export const letters = (seed) => { const l = [...String(seed).toLowerCase()].filter((c) => /[a-z0-9]/.test(c)).map((c) => ((/\d/.test(c) ? c.charCodeAt(0) - 22 : c.charCodeAt(0) - 97) * 0.6180339) % 1); return l.length ? l : [0.3, 0.7, 0.5] }
/** Kelimeler ayrı: "omer-gumus" → [[…],[…]] */
export const words = (seed) => String(seed).split(/[^a-zA-Z0-9]+/).filter(Boolean).slice(0, 2).map(letters)
export const DEG = Math.PI / 180

/** Işığın çarptığı siyah küre: sol üstten parlak, altında yumuşak temas gölgesi, kenarında vurgu ışığı */
export function orb(c, x, y, R, p, { rim = p.accent, from = 40 * DEG } = {}) {
  const ink = p.dark ? "#000000" : p.ink
  c.save()
  let g = c.createRadialGradient(x + R * 0.35, y + R * 0.55, R * 0.4, x + R * 0.35, y + R * 0.55, R * 1.55)
  g.addColorStop(0, rgba(ink, 0.42)); g.addColorStop(1, rgba(ink, 0)); c.fillStyle = g; c.fillRect(x - 2 * R, y - 2 * R, 5 * R, 5 * R)
  g = c.createRadialGradient(x - R * 0.38, y - R * 0.42, R * 0.04, x, y, R)
  g.addColorStop(0, ok(p.ink, p.dark ? "#3a3a46" : "#ffffff", p.dark ? 0.94 : 0.42)); g.addColorStop(0.32, p.dark ? "#1b1b22" : ok(p.ink, "#ffffff", 0.08)); g.addColorStop(1, p.dark ? "#050507" : ok(p.ink, "#000000", 0.55))
  c.fillStyle = g; c.beginPath(); c.arc(x, y, R, 0, 7); c.fill()
  c.clip(); g = c.createRadialGradient(x + Math.cos(from) * R * 1.15, y + Math.sin(from) * R * 1.15, 0, x + Math.cos(from) * R * 1.15, y + Math.sin(from) * R * 1.15, R * 1.15)
  g.addColorStop(0, rgba(rim, 0.95)); g.addColorStop(0.35, rgba(rim, 0.42)); g.addColorStop(1, rgba(rim, 0)); c.fillStyle = g; c.fillRect(x - R, y - R, 2 * R, 2 * R)
  c.restore()
}

let tile
/** Kâğıt greni: düz renk ekran gibi değil, baskı gibi dursun */
export function grain(c, w, h, dark) {
  if (!tile) {
    tile = document.createElement("canvas"); tile.width = tile.height = 192
    const x = tile.getContext("2d"), d = x.createImageData(192, 192); let a = 7
    for (let i = 0; i < d.data.length; i += 4) { a = (Math.imul(a, 1103515245) + 12345) >>> 0; const v = (a >>> 16) & 255; d.data[i] = d.data[i + 1] = d.data[i + 2] = v; d.data[i + 3] = 255 }
    x.putImageData(d, 0, 0)
  }
  c.save(); const k = c.getTransform().a || 1; c.scale(1 / k, 1 / k); c.globalCompositeOperation = "overlay"; c.globalAlpha = dark ? 0.1 : 0.075; c.fillStyle = c.createPattern(tile, "repeat"); c.fillRect(0, 0, w * k, h * k); c.restore()
}
