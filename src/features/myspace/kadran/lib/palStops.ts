/**
 * Paletin üç durağı (`--brand-from/via/to`) rgb olarak: mesai halkasının ve kadran süslerinin
 * degradesi SVG'de çizildiği için CSS değişkeni doğrudan kullanılamıyor. Açık temada paletin açık
 * uçları beyaz camda kaybolmasın diye son durak hafif koyulaşır (sohbet çubuğu simgelerinin kuralı).
 */
const parse = (v: string): number[] | null => {
  const s = v.trim()
  const hex = /^#([0-9a-f]{6})$/i.exec(s)
  if (hex) return [0, 2, 4].map((i) => parseInt(hex[1].slice(i, i + 2), 16))
  const rgb = /^rgba?\(\s*([\d.]+)[\s,]+([\d.]+)[\s,]+([\d.]+)/i.exec(s)
  return rgb ? [1, 2, 3].map((i) => Math.round(Number(rgb[i]))) : null
}

export function palStops(node: Element = document.documentElement, dark = false): number[][] {
  const cs = getComputedStyle(node)
  const out = ["--brand-from", "--brand-via", "--brand-to"]
    .map((n) => parse(cs.getPropertyValue(n)))
    .filter((x): x is number[] => Boolean(x))
  if (!dark && out.length) {
    const last = out[out.length - 1]
    const lum = (0.2126 * last[0] + 0.7152 * last[1] + 0.0722 * last[2]) / 255
    if (lum > 0.72) out[out.length - 1] = last.map((c) => Math.round(c * 0.78))
  }
  return out.length
    ? out
    : [
        [81, 91, 212],
        [129, 52, 175],
        [221, 42, 123],
      ]
}

const mix = (a: number[], b: number[], t: number) => a.map((v, i) => Math.round(v + (b[i] - v) * t))
const lin = (c: number) => {
  const s = c / 255
  return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4
}
/** Göreli parlaklık (WCAG). */
export const luminance = (rgb: number[]): number =>
  0.2126 * lin(rgb[0]) + 0.7152 * lin(rgb[1]) + 0.0722 * lin(rgb[2])

/**
 * Mesai halkasının rengi (vizyon prototipi): "Yeni sohbet" düğmesinin logo renkleri — paletin ilk
 * durağı → logo moru (`--brand-logo-4`) → logo pembesi (`--brand-logo-2`); gün maviden pembeye
 * ilerler. Logo rengi tanımsız ya da beyaz olan palette paletin kendi durağına düşer.
 */
export function ringStops(node: Element = document.documentElement, dark = false): number[][] {
  const cs = getComputedStyle(node)
  const read = (name: string, fallback: string): number[] | null => {
    const v = parse(cs.getPropertyValue(name))
    return v && luminance(v) < 0.85 ? v : parse(cs.getPropertyValue(fallback))
  }
  const out = [
    parse(cs.getPropertyValue("--brand-from")),
    read("--brand-logo-4", "--brand-via"),
    read("--brand-logo-2", "--brand-to"),
  ].filter((x): x is number[] => Boolean(x))
  return out.length === 3 ? out : palStops(node, dark)
}

/**
 * Üstüne beyaz yazı konacak dolgu: renk aynı ton kalır, beyaz yazı AA (4,5:1) tutana dek koyulaşır.
 * Halkadaki yüzde ve ✓ dairesi bunu kullanır (açık uçta beyaz yazı okunmazdı).
 */
export function onWhite(rgb: number[]): number[] {
  let c = rgb
  for (let i = 0; i < 24 && 1.05 / (luminance(c) + 0.05) < 4.5; i++) c = mix(c, [0, 0, 0], 0.08)
  return c
}

export const rgbText = (c: number[]): string => `rgb(${c.join(",")})`
