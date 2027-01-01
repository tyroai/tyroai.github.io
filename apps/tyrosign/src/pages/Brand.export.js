// Marka dosyaları: işaret SVG ve PNG, palet Adobe renk takası (.ase). Hepsi tarayıcıda üretilir.
import { downloadBlob, downloadText, slug } from "@tyro/ui"
import { company } from "@tyro/world"
import { markSvg, pal, TONE_LABEL, TONES } from "../brand/index.js"
import { toBlob } from "../export/raster.js"

const file = (id, end) => `${slug(company(id).short)}-${end}`
export const saveSvg = (id, color) => downloadText(markSvg(id, { color, size: 512 }), file(id, "isaret.svg"), "image/svg+xml")
export const savePng = async (id, color) => downloadBlob(await toBlob(markSvg(id, { color, size: 1024 }), 1024, 1024), file(id, "isaret.png"))
/** ASE: grup başı, beş RGB rengi (açık), beş RGB rengi (koyu), grup sonu */
export function aseBytes(paletteId) {
  const out = [], u16 = (v) => out.push((v >> 8) & 255, v & 255), u32 = (v) => { u16((v >>> 16) & 0xffff); u16(v & 0xffff) }, f32 = (v) => { const b = new DataView(new ArrayBuffer(4)); b.setFloat32(0, v); u32(b.getUint32(0)) }
  const str = (s) => { u16(s.length + 1); for (const c of s) u16(c.charCodeAt(0)); u16(0) }, sets = [false, true].map((d) => pal(paletteId, d))
  out.push(65, 83, 69, 70); u16(1); u16(0); u32(2 + sets.length * 5)
  const title = `tyro ${sets[0].label}`; u16(0xc001); u32(2 + 2 * (title.length + 1)); str(title)
  for (const p of sets) p.tones.forEach((hex, k) => { const name = `${TONE_LABEL[TONES[k]]}${p.dark ? " koyu" : ""}`; u16(1); u32(2 + 2 * (name.length + 1) + 4 + 12 + 2); str(name); out.push(82, 71, 66, 32); [1, 3, 5].forEach((i) => f32(parseInt(hex.slice(i, i + 2), 16) / 255)); u16(0) })
  u16(0xc002); u32(0)
  return new Uint8Array(out)
}
export const saveAse = (paletteId) => downloadBlob(new Blob([aseBytes(paletteId)], { type: "application/octet-stream" }), `tyro-${slug(pal(paletteId).label)}.ase`)
