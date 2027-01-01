// Karekod: eş zamanlı, vektör. Okunurluk: M düzeltme, 4 modül boşluk çağıranın işi.
import QRCode from "qrcode"
const cache = new Map()
/** qr("https://…") → { n: modül sayısı, d: SVG yolu (n×n birim), has(x, y) } */
export function qr(text, level = "M") {
  const k = `${level}${text}`
  if (!cache.has(k)) {
    const { size: n, data } = QRCode.create(text, { errorCorrectionLevel: level }).modules, has = (x, y) => !!data[y * n + x]
    let d = ""
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (has(x, y)) { let w = 1; while (x + w < n && has(x + w, y)) w++; d += `M${x} ${y}h${w}v1h-${w}z`; x += w }
    cache.set(k, { n, d, has })
  }
  return cache.get(k)
}
