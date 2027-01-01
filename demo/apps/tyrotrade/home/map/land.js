// Yeryüzünün resmi ve sayıları: hangi alan hangi dosyada, bir noktanın yüksekliği, kara mı deniz mi. Dosyaları pisir.mjs üretir.
import afrika from "./yer/afrika.webp"
import amerika from "./yer/amerika.webp"
import asya from "./yer/asya.webp"
import avrupa from "./yer/avrupa.webp"
import dunya from "./yer/dunya.webp"
import dunyaK from "./yer/dunya-k.webp"
import KOT from "./yer/kot.json"

const RAD = Math.PI / 180, bytes = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0)), UP = bytes(KOT.up), DRY = bytes(KOT.land)
export const latOf = (m) => (2.5 * (Math.atan(Math.exp(-0.8 * m * RAD)) - Math.PI / 4)) / RAD
/** [batı, doğu, kuzey, güney], harita biriminde */
export const AREA = KOT.alan
export const PICTURE = { dunya, avrupa, asya, afrika, amerika }, SMALL = dunyaK
const lon = (x) => ((((x + 180) % 360) + 360) % 360)
/** Kara mı? (yarım derece) */
export const dry = (x, y) => { const i = Math.floor(lon(x) * 2), j = Math.floor((90 - latOf(y)) * 2); if (j < 0 || j >= KOT.L) return true; const n = j * KOT.W + i; return (DRY[n >> 3] >> (n & 7)) & 1 }
/** 0…1: sıradağın yüksekliği. Komşu dört değer arasında yumuşar */
export function high(x, y) {
  const u = lon(x) / KOT.step - 0.5, v = (90 - latOf(y)) / KOT.step - 0.5, i = Math.floor(u), j = Math.floor(v), f = u - i, g = v - j, at = (a, b) => UP[Math.min(KOT.h - 1, Math.max(0, b)) * KOT.w + ((a + KOT.w) % KOT.w)] / 255
  return (at(i, j) * (1 - f) + at(i + 1, j) * f) * (1 - g) + (at(i, j + 1) * (1 - f) + at(i + 1, j + 1) * f) * g
}
