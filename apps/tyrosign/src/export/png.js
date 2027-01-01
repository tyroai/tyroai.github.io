// Gerçek ölçüde PNG: piksel birebir, baskı yüzeyinde çözünürlük (dpi) dosyanın içinde yazar. Birden çok dosya tek .zip olur.
import { downloadBlob } from "@tyro/ui"
import { surfaceSvg } from "../cards/index.jsx"
import { cardUrl, surface } from "../state/index.js"
import { toCanvas } from "./raster.js"

const TABLE = Uint32Array.from({ length: 256 }, (_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0 })
const crc = (b) => { let c = 0xffffffff; for (const x of b) c = TABLE[(c ^ x) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0 }
const bytes = async (blob) => new Uint8Array(await blob.arrayBuffer())

/** PNG'ye fiziksel ölçü yaz (pHYs): 600 dpi'lik kart, sayfa programına 85×55 mm olarak girer */
export async function withDpi(blob, dpi) {
  const b = await bytes(blob), c = new Uint8Array(21), v = new DataView(c.buffer), ppm = Math.round(dpi / 0.0254)
  v.setUint32(0, 9); c.set([112, 72, 89, 115], 4); v.setUint32(8, ppm); v.setUint32(12, ppm); c[16] = 1; v.setUint32(17, crc(c.subarray(4, 17)))
  return new Blob([b.subarray(0, 33), c, b.subarray(33)], { type: "image/png" })
}
/** Sıkıştırmasız .zip (PNG zaten sıkışık): files = [{ name, blob }] */
export async function zip(files) {
  const parts = [], dir = []; let at = 0
  for (const f of files) {
    const data = await bytes(f.blob), name = new TextEncoder().encode(f.name), sum = crc(data)
    const head = (sig, extra) => { const h = new Uint8Array((sig === 0x04034b50 ? 30 : 46) + name.length), v = new DataView(h.buffer), o = extra ? 2 : 0; v.setUint32(0, sig, true); if (extra) v.setUint16(4, 20, true); v.setUint16(4 + o, 20, true); v.setUint16(6 + o, 0x800, true); v.setUint16(12 + o, 0x5a21, true); v.setUint32(14 + o, sum, true); v.setUint32(18 + o, data.length, true); v.setUint32(22 + o, data.length, true); v.setUint16(26 + o, name.length, true); if (extra) v.setUint32(42, at, true); h.set(name, h.length - name.length); return h }
    dir.push(head(0x02014b50, true)); const h = head(0x04034b50)
    parts.push(h, data); at += h.length + data.length
  }
  const size = dir.reduce((a, d) => a + d.length, 0), end = new Uint8Array(22), v = new DataView(end.buffer)
  v.setUint32(0, 0x06054b50, true); v.setUint16(8, files.length, true); v.setUint16(10, files.length, true); v.setUint32(12, size, true); v.setUint32(16, at, true)
  return new Blob([...parts, ...dir, end], { type: "application/zip" })
}

const PART = { "card-front": "kart-on", "card-back": "kart-arka", cover: "linkedin-kapagi", post: "gonderi", background: "toplanti-arkasi", avatar: "avatar", badge: "yaka-karti" }
export const CARD_DPI = 600
/** Yüzeyin dosyadaki piksel ölçüsü */
export function pixelsOf(id) { const s = surface(id), k = s.unit === "mm" ? CARD_DPI / 25.4 : 1; return { w: Math.round(s.w * k), h: Math.round(s.h * k) } }
export const fileOf = (i, id) => { const { w, h } = pixelsOf(id); return `${i.slug}-${PART[id]}-${w}x${h}.png` }
export async function pngOf(i, id, o = {}) {
  const { w, h } = pixelsOf(id), c = await toCanvas(surfaceSvg(i, id, { url: cardUrl(i.id), ...o }), w, h), blob = await new Promise((ok) => c.toBlob(ok, "image/png"))
  return surface(id).unit === "mm" ? withDpi(blob, CARD_DPI) : blob
}
/** Yüzeyi indir; ids dizisiyse hepsi tek pakette → dosya adı */
export async function savePng(i, ids, o) {
  if (!Array.isArray(ids)) { const name = fileOf(i, ids); downloadBlob(await pngOf(i, ids, o), name); return name }
  const files = []; for (const id of ids) files.push({ name: fileOf(i, id), blob: await pngOf(i, id, o) })
  const name = `${i.slug}-gorseller.zip`; downloadBlob(await zip(files), name); return name
}
