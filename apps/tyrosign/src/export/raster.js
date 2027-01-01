// SVG → tuval / PNG / JPEG: istenen ölçü birebir, uygulamanın yazı tipi (Onest) ve görseller dosyanın içine gömülür.
import latin from "@fontsource-variable/onest/files/onest-latin-wght-normal.woff2?url"
import latinExt from "@fontsource-variable/onest/files/onest-latin-ext-wght-normal.woff2?url"

const b64 = async (url) => { const b = await (await fetch(url)).blob(); return new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = no; r.readAsDataURL(b) }) }
let font
/** @font-face metni (Türkçe harfler dahil), data adresiyle */
export const fontCss = () => (font ??= Promise.all([b64(latin), b64(latinExt)]).then(([a, b]) => `@font-face{font-family:"Onest Variable";font-weight:100 900;src:url(${b}) format("woff2");unicode-range:U+0100-02BA,U+1E00-1E9F,U+20A0-20C0}@font-face{font-family:"Onest Variable";font-weight:100 900;src:url(${a}) format("woff2");unicode-range:U+0000-00FF,U+0131,U+0152-0153,U+2000-206F,U+20AC}`))
const pics = new Map()
/** Adresli görselleri ve yazı tipini SVG metninin içine göm: tek başına açılan dosya */
export async function standalone(svg) {
  let out = svg
  for (const url of new Set([...svg.matchAll(/href="((?!data:|#)[^"]+\.(?:jpe?g|png|webp)[^"]*)"/g)].map((m) => m[1]))) { if (!pics.has(url)) pics.set(url, b64(url)); out = out.replaceAll(`href="${url}"`, `href="${await pics.get(url)}"`) }
  const css = out.includes("<text") && (await fontCss())
  return css ? out.replace(/<svg[^>]*>/, (m) => `${m}<style>${css}</style>`) : out
}
const STRIP = 44, CELL = 40, later = (ms) => new Promise((ok) => setTimeout(ok, ms))
/**
 * SVG metni → w×h piksellik tuval (ekran yoğunluğu karışmaz), yazısı kesin boyanmış. Tarayıcı gömülü yazı tipini resim
 * yüklendikten sonra çözer ve ilk çizimi yazısız verir; burada resmin altına her kalınlıktan iki harflik bir şerit eklenir,
 * şerit boyanana dek beklenir, sonra yalnız resim alınır.
 */
export async function toCanvas(svg, w, h) {
  const c = document.createElement("canvas"); c.width = w; c.height = h
  const x = c.getContext("2d"), weights = svg.includes("<text") ? [...new Set(["400", ...[...svg.matchAll(/font-weight="(\d+)"/g)].map((m) => m[1])])] : []
  const inner = (await standalone(svg)).replace(/<svg([^>]*?)>/, (m, a) => `<svg${a.replace(/\s(width|height)="[^"]*"/g, "")} width="${w}" height="${h}">`)
  const probe = weights.map((k, n) => ["H", "\u015e"].map((t, q) => `<text x="${(n * 2 + q) * CELL + 4}" y="${h + 32}" font-size="30" font-weight="${k}">${t}</text>`).join("")).join(""), W = Math.max(w, weights.length * 2 * CELL)
  const img = new Image(), url = URL.createObjectURL(new Blob([`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${h + STRIP}">${inner}<g font-family="Onest Variable" fill="#000">${probe}</g></svg>`], { type: "image/svg+xml" }))
  img.src = url
  try {
    await img.decode()
    const s = document.createElement("canvas"); s.width = Math.max(1, weights.length * 2 * CELL); s.height = STRIP
    const y = s.getContext("2d", { willReadFrequently: true })
    for (let k = 0; weights.length && k < 120; k++) {
      y.clearRect(0, 0, s.width, STRIP); y.drawImage(img, 0, h, s.width, STRIP, 0, 0, s.width, STRIP)
      const px = y.getImageData(0, 0, s.width, STRIP).data, seen = new Set(); for (let q = 3; q < px.length; q += 4) if (px[q] > 120) seen.add(Math.floor((((q - 3) / 4) % s.width) / CELL))
      if (seen.size === weights.length * 2) break
      await later(25)
    }
    x.imageSmoothingQuality = "high"; x.drawImage(img, 0, 0, w, h, 0, 0, w, h)
  } finally { URL.revokeObjectURL(url) }
  return c
}
/** type: "image/png" | "image/jpeg" → Blob */
export const toBlob = async (svg, w, h, type = "image/png", q = 0.92) => { const c = await toCanvas(svg, w, h); return new Promise((ok) => c.toBlob(ok, type, q)) }
export const toDataUrl = async (svg, w, h, type = "image/png", q = 0.9) => (await toCanvas(svg, w, h)).toDataURL(type, q)
