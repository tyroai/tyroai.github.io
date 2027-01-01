// Küçük PDF yazıcı ve kart baskısı. Sayfa: 85×55 mm kesim, her yanda 3 mm taşma, kesim çizgileri vektör ve bütün kalıplarda.
// Yaldız ikinci renk olarak ayrı kalıptır (Separation), kabartmanın kalıpları son sayfalardadır.
import { downloadBlob } from "@tyro/ui"
import { pal } from "../brand/index.js"
import { surfaceSvg } from "../cards/index.jsx"
import { cardUrl } from "../state/index.js"
import { plateName, split } from "../pages/Card.plate.js"
import { toCanvas } from "./raster.js"

const K = 72 / 25.4, TRIM = [85, 55], BLEED = 3, SLUG = 11, DPI = 600, PLATE_DPI = 1200
const n = (v) => String(Math.round(v * 1000) / 1000), enc = new TextEncoder()
const deflate = async (b) => new Uint8Array(await new Response(new Blob([b]).stream().pipeThrough(new CompressionStream("deflate"))).arrayBuffer())
/** Türkçe metin: UTF-16 onaltılık */
const str = (s) => `<FEFF${[...s].map((c) => c.charCodeAt(0).toString(16).padStart(4, "0")).join("").toUpperCase()}>`

function writer() {
  const list = []
  return {
    add(dict, stream) { list.push([dict, stream]); return list.length },
    fill(id, dict) { list[id - 1][0] = dict; return this },
    build(root, info) {
      const out = [enc.encode("%PDF-1.6\n%\u00e2\u00e3\n")], at = []; let pos = out[0].length
      const push = (x) => { const b = typeof x === "string" ? enc.encode(x) : x; out.push(b); pos += b.length }
      list.forEach(([dict, stream], k) => { at.push(pos); push(`${k + 1} 0 obj\n`); if (stream) { push(`${dict.replace(/>>\s*$/, ` /Length ${stream.length} >>`)}\nstream\n`); push(stream); push("\nendstream") } else push(dict); push("\nendobj\n") })
      const start = pos
      push(`xref\n0 ${list.length + 1}\n0000000000 65535 f \n${at.map((p) => `${String(p).padStart(10, "0")} 00000 n \n`).join("")}trailer\n<< /Size ${list.length + 1} /Root ${root} 0 R /Info ${info} 0 R >>\nstartxref\n${start}\n%%EOF\n`)
      return new Blob(out, { type: "application/pdf" })
    },
  }
}
/** Tuval → görsel nesnesi. Düz alanlar kayıpsız saklanır; ağır eser JPEG olarak gömülür. */
async function image(pdf, c) {
  const { width: w, height: h } = c, px = c.getContext("2d").getImageData(0, 0, w, h).data, rows = new Uint8Array((w * 3 + 1) * h)
  for (let y = 0, o = 0; y < h; y++) { rows[o++] = 2; for (let x = 0; x < w; x++) for (let k = 0; k < 3; k++) { const i = (y * w + x) * 4 + k; rows[o++] = px[i] - (y ? px[i - w * 4] : 0) } }
  const flat = await deflate(rows), head = `<< /Type /XObject /Subtype /Image /Width ${w} /Height ${h} /ColorSpace /DeviceRGB /BitsPerComponent 8`
  if (flat.length < 2.4e6) return pdf.add(`${head} /Filter /FlateDecode /DecodeParms << /Predictor 15 /Colors 3 /BitsPerComponent 8 /Columns ${w} >> >>`, flat)
  const jpg = new Uint8Array(await (await new Promise((ok) => c.toBlob(ok, "image/jpeg", 0.95))).arrayBuffer())
  return pdf.add(`${head} /Filter /DCTDecode >>`, jpg)
}
/** İkinci kalıp: 1200 dpi, tek bit; yalnız basılacak yer */
async function stencil(pdf, svg) {
  const w = Math.round((91 / 25.4) * PLATE_DPI), h = Math.round((61 / 25.4) * PLATE_DPI), c = await toCanvas(svg, w, h), px = c.getContext("2d").getImageData(0, 0, w, h).data, row = Math.ceil(w / 8), b = new Uint8Array(row * h)
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (px[(y * w + x) * 4] > 127) b[y * row + (x >> 3)] |= 128 >> (x & 7)
  return pdf.add(`<< /Type /XObject /Subtype /Image /ImageMask true /Width ${w} /Height ${h} /BitsPerComponent 1 /Decode [1 0] /Filter /FlateDecode >>`, await deflate(b))
}
const spot = (name, hex) => `[/Separation /${name} /DeviceRGB << /FunctionType 2 /Domain [0 1] /C0 [1 1 1] /C1 [${[1, 3, 5].map((i) => n(parseInt(hex.slice(i, i + 2), 16) / 255)).join(" ")}] /N 1 >>]`
/** Kesim çizgileri: taşmanın dışında başlar, 5 mm */
const marks = () => {
  const [w, h] = TRIM, o = SLUG + BLEED, s = SLUG - 5.5, e = SLUG - 0.5, W = w + 2 * o, H = h + 2 * o, L = (a, b, c, d) => `${n(a * K)} ${n(b * K)} m ${n(c * K)} ${n(d * K)} l S\n`
  return `/All CS 1 SCN 0.25 w\n${[o, o + w].map((x) => L(x, s, x, e) + L(x, H - s, x, H - e)).join("")}${[o, o + h].map((y) => L(s, y, e, y) + L(W - s, y, W - e, y)).join("")}`
}
/** Kimlik → baskı PDF'i (Blob): ön, arka, kabartmada kalıp sayfaları */
export async function cardPdf(i) {
  const pdf = writer(), pages = [], p = pal(i.palette), box = [TRIM[0] + 2 * BLEED, TRIM[1] + 2 * BLEED], px = box.map((v) => Math.round((v / 25.4) * DPI)), parent = 1
  pdf.add("") // ağaç, sonda dolar
  const all = `/All ${spot("All", "#000000")}`, W = box[0] + 2 * SLUG, H = box[1] + 2 * SLUG
  const page = async (draw, spaces = "", x = "") => {
    const body = pdf.add("<< /Filter /FlateDecode >>", await deflate(enc.encode(`${draw}${marks()}`))), r = (a) => `[${[a, a, W - a, H - a].map((v) => n(v * K)).join(" ")}]`
    pages.push(pdf.add(`<< /Type /Page /Parent ${parent} 0 R /MediaBox ${r(0)} /CropBox ${r(0)} /BleedBox ${r(SLUG)} /TrimBox ${r(SLUG + BLEED)} /Contents ${body} 0 R /Resources << /ColorSpace << ${all} ${spaces} >> /XObject << ${x} >> >> >>`))
  }
  const place = `q ${n(box[0] * K)} 0 0 ${n(box[1] * K)} ${n(SLUG * K)} ${n(SLUG * K)} cm`, foil = i.paper === "yaldiz", press = i.paper === "kabartma"
  const moulds = []
  for (const side of ["card-front", "card-back"]) {
    const svg = surfaceSvg(i, side, { bleed: true, url: cardUrl(i.id) }), cut = foil || press ? split(svg, { name: plateName(i), over: foil }) : null, two = cut && /<(path|text|circle|rect|use|ellipse|polygon)[^>]*#fff/.test(cut.plate)
    const im = await image(pdf, await toCanvas(two ? cut.ink : svg, ...px)), pl = two ? await stencil(pdf, cut.plate) : null
    await page(`${place} /Im Do Q\n${pl && foil ? `${place} /Yaldiz cs 1 scn /Pl Do Q\n` : ""}`, pl && foil ? `/Yaldiz ${spot("Yaldiz", cut.tone ?? p.accent)}` : "", `/Im ${im} 0 R${pl && foil ? ` /Pl ${pl} 0 R` : ""}`)
    if (pl && press) moulds.push(pl)
  }
  for (const m of moulds) await page(`${place} /Kabartma cs 1 scn /Pl Do Q\n`, `/Kabartma ${spot("Kabartma", "#111111")}`, `/Pl ${m} 0 R`)
  const root = pdf.add(`<< /Type /Catalog /Pages ${parent} 0 R >>`), info = pdf.add(`<< /Title ${str(`${i.name}, kartvizit`)} /Creator ${str("tyro Sign")} >>`)
  return pdf.fill(parent, `<< /Type /Pages /Count ${pages.length} /Kids [${pages.map((x) => `${x} 0 R`).join(" ")}] >>`).build(root, info)
}
export async function savePdf(i) { const name = `${i.slug}-kartvizit-85x55-3mm.pdf`, b = await cardPdf(i); downloadBlob(b, name); return { name, size: b.size } }
