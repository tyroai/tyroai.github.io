// Sekiz palet, her biri beş ton ve koyu karşılığı. Ekranlar yalnız `pal(id, dark)` ile okur.
// Kural: vurgunun yanına akrabası değil, karşı kıyıdan bir renk gelir (mühür kırmızısı + seladon, petrol + erguvan).
const P = (id, label, light, dark) => ({ id, label, light, dark })
//                                 ground     tint       second     accent     ink
export const PALETTES = [
  P("muhur", "Mühür", ["#f6efe4", "#f0cdb6", "#7f9c8c", "#d13a1c", "#231512"], ["#1b1110", "#3a1f19", "#8fb3a1", "#ff6a47", "#f8ebe0"]),
  P("cini", "Çini", ["#edf5f3", "#b4e2dc", "#0f9c97", "#1f3fd1", "#0b1236"], ["#0a1028", "#15274f", "#35c9bd", "#8aa2ff", "#e8f2fb"]),
  P("safran", "Safran", ["#fdf4db", "#ffd66e", "#7b4a9c", "#e07f00", "#2a1433"], ["#1c1022", "#3d2417", "#b78ad8", "#ffb12b", "#fdf1d6"]),
  P("zeytin", "Zeytin", ["#f3f3e2", "#d3dba0", "#cf7f63", "#61701a", "#1d210c"], ["#13170a", "#29311a", "#eb9f83", "#bccd5b", "#f3f5e0"]),
  P("lale", "Lale", ["#fdeef0", "#ffc2cc", "#f0713a", "#cf0f6d", "#330a28"], ["#1f0819", "#45122f", "#ff9360", "#ff62a5", "#ffe9f0"]),
  P("bogaz", "Boğaz", ["#ebf1f1", "#bed3d6", "#c2759b", "#0b6373", "#09212a"], ["#07171d", "#123440", "#e29dbd", "#4cc3d2", "#e6f3f5"]),
  P("kestane", "Kestane", ["#f6eee5", "#e8c4a1", "#7fa8c9", "#84381a", "#27120a"], ["#1a0e08", "#3a2114", "#9cc4e2", "#ec8d5a", "#faece0"]),
  P("gece", "Gece", ["#f2f0f8", "#d4c9f3", "#a9d62b", "#6f4fdc", "#0d0a16"], ["#0b0913", "#221b3a", "#c8f04f", "#b7a0ff", "#f3effd"]),
]
export const TONES = ["ground", "tint", "second", "accent", "ink"]
export const TONE_LABEL = { ground: "Zemin", tint: "Yüzey", second: "Eşlik", accent: "Vurgu", ink: "Mürekkep" }

const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16))
const hex = (c) => `#${c.map((v) => Math.round(Math.min(255, Math.max(0, v))).toString(16).padStart(2, "0")).join("")}`
/** İki rengi karıştır: t=0 → a, t=1 → b */
export const mix = (a, b, t) => { const x = rgb(a), y = rgb(b); return hex(x.map((v, i) => v + (y[i] - v) * t)) }
const lum = (h) => { const [r, g, b] = rgb(h).map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4 }); return 0.2126 * r + 0.7152 * g + 0.0722 * b }
/** WCAG kontrast oranı, 1..21 */
export const contrast = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05) }
export const rgba = (h, a) => `rgba(${rgb(h).join(",")},${a})`
/** Baskı karşılığı [C, M, Y, K] yüzde */
export const cmyk = (h) => { const [r, g, b] = rgb(h).map((v) => v / 255), k = 1 - Math.max(r, g, b); return k === 1 ? [0, 0, 0, 100] : [...[r, g, b].map((v) => Math.round(((1 - v - k) / (1 - k)) * 100)), Math.round(k * 100)] }
const until = (c, to, ground, min) => { for (let t = 0; t <= 1; t += 0.04) { const x = mix(c, to, t); if (contrast(x, ground) >= min) return x } return to }

const cache = new Map()
/** Palet: { id, label, dark, ground, tint, second, accent, ink, accentInk, secondInk, muted, line, onAccent, tones[5] } */
export function pal(id, dark = false) {
  const k = `${id}${dark ? ":d" : ""}`
  if (!cache.has(k)) {
    const p = PALETTES.find((x) => x.id === id) ?? PALETTES[0], tones = dark ? p.dark : p.light, [ground, tint, second, accent, ink] = tones
    cache.set(k, { id: p.id, label: p.label, dark, tones, ground, tint, second, accent, ink,
      accentInk: until(accent, ink, ground, 4.6), secondInk: until(second, ink, ground, 4.6), muted: until(mix(ink, ground, 0.42), ink, ground, 4.6), line: mix(ground, ink, 0.16),
      onAccent: contrast("#ffffff", accent) >= contrast("#120d0b", accent) * 0.62 ? "#ffffff" : "#120d0b" })
  }
  return cache.get(k)
}
