// SVG → tuval / PNG / JPEG: istenen ölçü birebir, uygulamanın yazı tipi (Onest) ve adresli görseller dosyanın içine gömülür.
import latin from "@fontsource-variable/onest/files/onest-latin-wght-normal.woff2?url"
import latinExt from "@fontsource-variable/onest/files/onest-latin-ext-wght-normal.woff2?url"

const b64 = async (url) => { const b = await (await fetch(url)).blob(); return new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = no; r.readAsDataURL(b) }) }
let font
const face = (names, src, range) => names.map((n) => `@font-face{font-family:"${n}";font-weight:100 900;src:url(${src}) format("woff2");unicode-range:${range}}`).join("")
/** @font-face metni (Türkçe harfler dahil), data adresiyle */
export const fontCss = () => (font ??= Promise.all([b64(latin), b64(latinExt)]).then(([a, b]) => {
  const names = ["Onest Variable", "Inter Variable"]
  return face(names, b, "U+0100-02BA,U+1E00-1E9F,U+20A0-20C0") + face(names, a, "U+0000-00FF,U+0131,U+0152-0153,U+2000-206F,U+20AC,U+2190-2193,U+2212")
}))
const pics = new Map()
/** Adresli görselleri ve yazı tipini SVG metninin içine göm: tek başına açılan dosya */
export async function standalone(svg) {
  let out = svg
  for (const url of new Set([...svg.matchAll(/href="((?!data:|#)[^"]+\.(?:jpe?g|png|webp)[^"]*)"/g)].map((m) => m[1]))) { if (!pics.has(url)) pics.set(url, b64(url)); out = out.replaceAll(`href="${url}"`, `href="${await pics.get(url)}"`) }
  if (!out.includes("<text")) return out
  const css = await fontCss()
  return out.replace(/<svg[^>]*>/, (m) => `${m}<style>${css}</style>`)
}
/** Gömülü yazı tipi sayfanın ilk çeviriminde geç yetişir (yazı boş çıkar): latin ve Türkçe harfler mürekkep bırakana kadar dene */
let warm
const ready = () => (warm ??= (async () => {
  const probe = '<svg viewBox="0 0 40 20" xmlns="http://www.w3.org/2000/svg"><g font-family="Onest Variable" font-size="16" font-weight="640"><text x="1" y="16">H</text><text x="21" y="16">Ş</text></g></svg>'
  for (let k = 0; k < 12; k++) {
    const d = (await draw(probe, 40, 20)).getContext("2d").getImageData(0, 0, 40, 20).data, ink = [0, 0]
    for (let n = 3; n < d.length; n += 4) if (d[n]) ink[(n >> 2) % 40 >= 20 ? 1 : 0]++
    if (ink[0] && ink[1]) return
    await new Promise((r) => setTimeout(r, 60))
  }
})())
/** SVG metni → w×h piksellik tuval (ekran yoğunluğu karışmaz) */
export async function svgToCanvas(svg, w, h) {
  if (svg.includes("<text")) await ready()
  return draw(svg, w, h)
}
async function draw(svg, w, h) {
  const img = new Image()
  const sized = (await standalone(svg)).replace(/<svg([^>]*?)>/, (_, a) => `<svg${a.replace(/\s(width|height)="[^"]*"/g, "")} width="${w}" height="${h}">`)
  img.src = URL.createObjectURL(new Blob([sized], { type: "image/svg+xml" }))
  await img.decode()
  const c = document.createElement("canvas")
  c.width = w; c.height = h
  const x = c.getContext("2d")
  x.imageSmoothingQuality = "high"
  x.drawImage(img, 0, 0, w, h)
  URL.revokeObjectURL(img.src)
  return c
}
