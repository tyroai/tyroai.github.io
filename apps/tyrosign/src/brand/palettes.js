// Dokuz palet, her biri beş ton ve koyu karşılığı. Ekranlar yalnız `pal(id, dark)` ile okur. Kişinin kendi rengi de bir palettir: `ozel-1f3fd1`.
// Kural: vurgunun yanına akrabası değil, karşı kıyıdan bir renk gelir (kızıl + seladon, petrol + erguvan).
const P = (id, label, light, dark) => ({ id, label, light, dark })
//                                 ground     tint       second     accent     ink
export const PALETTES = [
  P("muhur", "Kızıl", ["#f6efe4", "#f0cdb6", "#7f9c8c", "#d13a1c", "#231512"], ["#1b1110", "#3a1f19", "#8fb3a1", "#ff6a47", "#f8ebe0"]),
  P("cini", "Çini", ["#edf5f3", "#b4e2dc", "#0f9c97", "#1f3fd1", "#0b1236"], ["#0a1028", "#15274f", "#35c9bd", "#8aa2ff", "#e8f2fb"]),
  P("safran", "Safran", ["#fdf4db", "#ffd66e", "#7b4a9c", "#e07f00", "#2a1433"], ["#1c1022", "#3d2417", "#b78ad8", "#ffb12b", "#fdf1d6"]),
  P("zeytin", "Zeytin", ["#f3f3e2", "#d3dba0", "#cf7f63", "#61701a", "#1d210c"], ["#13170a", "#29311a", "#eb9f83", "#bccd5b", "#f3f5e0"]),
  P("lale", "Lale", ["#fdeef0", "#ffc2cc", "#f0713a", "#cf0f6d", "#330a28"], ["#1f0819", "#45122f", "#ff9360", "#ff62a5", "#ffe9f0"]),
  P("bogaz", "Boğaz", ["#ebf1f1", "#bed3d6", "#c2759b", "#0b6373", "#09212a"], ["#07171d", "#123440", "#e29dbd", "#4cc3d2", "#e6f3f5"]),
  P("kestane", "Kestane", ["#f6eee5", "#e8c4a1", "#7fa8c9", "#84381a", "#27120a"], ["#1a0e08", "#3a2114", "#9cc4e2", "#ec8d5a", "#faece0"]),
  P("gece", "Gece", ["#f2f0f8", "#d4c9f3", "#a9d62b", "#6f4fdc", "#0d0a16"], ["#0b0913", "#221b3a", "#c8f04f", "#b7a0ff", "#f3effd"]),
  // tyro'nun kendi renkleri: logodaki obsidyen küre ve ışığının leylağı
  P("tyro", "tyro", ["#f4f5f9", "#d3c8ff", "#7a5cf0", "#15131f", "#0b0b12"], ["#08080b", "#211d33", "#8f78ff", "#cfc2ff", "#f3f3f7"]),
]
/** tyro ürünlerinin renkleri: kendi rengini seçerken hazır durur */
export const FAMILY = [["Forecast", "#b45c00"], ["Sign", "#d6421f"], ["Franchise", "#c7286a"], ["Project", "#5a5bd8"], ["Trade", "#0a76bd"], ["Stock", "#0d8a6a"]].map(([label, hex]) => ({ id: `ozel-${hex.slice(1)}`, label, hex }))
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

// ── Kendi rengin: tek renkten beş ton ve koyu karşılığı. OKLCH'de kurulur, her renk aynı açıklıkta aynı ağırlıkta durur ──
const line = (v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4), bend = (v) => (v <= 0.0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - 0.055)
/** "#1f3fd1" → { l, c, h } */
export function lch(h6) {
  const [r, g, b] = rgb(h6).map((v) => line(v / 255)), L = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b), M = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b), S = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b)
  const a = 1.9779984951 * L - 2.428592205 * M + 0.4505937099 * S, z = 0.0259040371 * L + 0.7827717662 * M - 0.808675766 * S
  return { l: 0.2104542553 * L + 0.793617785 * M - 0.0040720468 * S, c: Math.hypot(a, z), h: (Math.atan2(z, a) * 180 / Math.PI + 360) % 360 }
}
/** { l, c, h } → "#…"; ekrana sığmayan doygunluk azalır, açıklık ve renk kalır */
export function fromLch(l, c, h) {
  for (let k = c; ; k -= 0.004) {
    const q = Math.max(0, k), a = q * Math.cos((h * Math.PI) / 180), z = q * Math.sin((h * Math.PI) / 180)
    const L = (l + 0.3963377774 * a + 0.2158037573 * z) ** 3, M = (l - 0.1055613458 * a - 0.0638541728 * z) ** 3, S = (l - 0.0894841775 * a - 1.291485548 * z) ** 3
    const v = [4.0767416621 * L - 3.3077115913 * M + 0.2309699292 * S, -1.2684380046 * L + 2.6097574011 * M - 0.3413193965 * S, -0.0041960863 * L - 0.7034186147 * M + 1.707614701 * S]
    if (q === 0 || v.every((x) => x > -0.0006 && x < 1.0006)) return hex(v.map((x) => bend(Math.min(1, Math.max(0, x))) * 255))
  }
}
/** Beyaz postada seçilmeyecek kadar açık rengi, tonunu bozmadan okunur yere indir → { hex, moved }. Sarı koyulunca haki olur: o yüzden kehribara döner */
export function gentle(seed) {
  const { l, c, h } = lch(seed), yellow = h > 72 && h < 118; let k = l, out = seed
  while (contrast(out, "#ffffff") < 3.1 && k > 0.2) { k -= 0.01; out = fromLch(k, c, yellow ? h - Math.min(h - 68, (l - k) * 150) : h) }
  return { hex: out, moved: out !== seed }
}
const OWN = /^ozel-([0-9a-f]{6})$/
/** Palet kişinin kendi rengi mi → "#…" ya da null */
export const ownHex = (id) => { const m = OWN.exec(id ?? ""); return m ? `#${m[1]}` : null }
export const ownId = (hex6) => `ozel-${hex6.slice(1).toLowerCase()}`
function own(id) {
  const seed = ownHex(id); if (!seed) return null
  const accent = gentle(seed).hex, { c, h } = lch(accent), soft = Math.min(1, c / 0.12), far = (h + 150) % 360
  return P(id, FAMILY.find((f) => f.id === id)?.label ?? "Kendi rengin",
    [fromLch(0.968, 0.014 * soft, h), fromLch(0.87, 0.072 * soft, h), fromLch(0.64, 0.02 + 0.1 * soft, far), accent, fromLch(0.2, 0.045 * soft, h)],
    [fromLch(0.165, 0.022 * soft, h), fromLch(0.3, 0.056 * soft, h), fromLch(0.8, 0.02 + 0.09 * soft, far), fromLch(0.77, Math.min(c, 0.15), h), fromLch(0.955, 0.012 * soft, h)])
}

const cache = new Map()
/** Palet: { id, label, dark, ground, tint, second, accent, ink, accentInk, secondInk, muted, line, onAccent, tones[5] } */
export function pal(id, dark = false) {
  const k = `${id}${dark ? ":d" : ""}`
  if (!cache.has(k)) {
    const p = PALETTES.find((x) => x.id === id) ?? own(id) ?? PALETTES[0], tones = dark ? p.dark : p.light, [ground, tint, second, accent, ink] = tones
    cache.set(k, { id: p.id, label: p.label, dark, tones, ground, tint, second, accent, ink,
      accentInk: until(accent, ink, ground, 4.6), secondInk: until(second, ink, ground, 4.6), muted: until(mix(ink, ground, 0.42), ink, ground, 4.6), line: mix(ground, ink, 0.16),
      onAccent: contrast("#ffffff", accent) >= contrast("#120d0b", accent) * 0.62 ? "#ffffff" : "#120d0b" })
  }
  return cache.get(k)
}
