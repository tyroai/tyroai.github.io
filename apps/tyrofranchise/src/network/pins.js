// Levha: Türkiye'nin üstüne dizilmiş ~12 bin iğne (altıgen örgü). Kabartma bu iğnelerin boyudur; komşuluk tabloları gölge için bir kez kurulur.
import { SHAPES, inside } from "@/state/index.js"

export const PITCH = 0.079
const ROW = PITCH * 0.8660254, K = Math.cos((39 * Math.PI) / 180), LON0 = 35.25, LAT0 = 39
export const X = (lon) => (lon - LON0) * K, Y = (lat) => lat - LAT0
export const lonOf = (x) => x / K + LON0, latOf = (y) => y + LAT0
/** Merkez: TYRO Tech, Maslak */
export const HQ = { x: X(29.02), y: Y(41.11) }
export const FLOOR = -0.78
const X0 = X(25.55), Y0 = Y(35.7), COLS = Math.ceil((X(45) - X0) / PITCH), ROWS = Math.ceil((Y(42.3) - Y0) / ROW)

let board = null
export function pins(phone = false) {
  if (board?.phone === phone) return board
  const grid = new Int32Array(COLS * ROWS).fill(-1), px = [], py = [], plate = []
  for (const s of SHAPES) {
    const r0 = Math.max(0, Math.floor((Y(s.box[1]) - Y0) / ROW)), r1 = Math.min(ROWS - 1, Math.ceil((Y(s.box[3]) - Y0) / ROW)), c0 = Math.max(0, Math.floor((X(s.box[0]) - X0) / PITCH) - 1), c1 = Math.min(COLS - 1, Math.ceil((X(s.box[2]) - X0) / PITCH))
    for (let r = r0; r <= r1; r++) for (let c = c0; c <= c1; c++) {
      if (grid[r * COLS + c] >= 0) continue
      const x = X0 + (c + (r & 1) / 2) * PITCH, y = Y0 + r * ROW
      if (inside(s, lonOf(x), latOf(y))) { grid[r * COLS + c] = px.length; px.push(x); py.push(y); plate.push(s.plate) }
    }
  }
  // Kameraya yakın olan önce çizilir: arkada kalan hiç boyanmaz (telefonda batıdan, masaüstünde güneyden bakılır)
  const n = px.length, order = Array.from({ length: n }, (_, i) => i).sort((p, q) => (phone ? px[p] - px[q] : py[p] - py[q])), pick = (a) => order.map((i) => a[i]), b = { n, px: Float32Array.from(pick(px)), py: Float32Array.from(pick(py)), plate: Uint8Array.from(pick(plate)), grid, phone }
  const seat = new Int32Array(n); order.forEach((was, i) => { seat[was] = i }); grid.forEach((v, k) => { if (v >= 0) grid[k] = seat[v] })
  b.near = Int32Array.from({ length: n * 6 }, (_, k) => { const i = (k / 6) | 0, a = ((k % 6) * Math.PI) / 3; return at(b, b.px[i] + Math.cos(a) * PITCH, b.py[i] + Math.sin(a) * PITCH) })
  b.wide = Int32Array.from({ length: n * 6 }, (_, k) => { const i = (k / 6) | 0, a = ((k % 6) * Math.PI) / 3 + 0.5; return at(b, b.px[i] + Math.cos(a) * PITCH * 3, b.py[i] + Math.sin(a) * PITCH * 3) })
  // rim: kıyı iğnesi (yan yüzü görünür) · deep: il sınırına uzaklık (iğne sayısı), çukurun yamacı buradan
  b.rim = new Uint8Array(n); b.deep = new Uint8Array(n)
  let ring = []
  for (let i = 0; i < n; i++) { let edge = false; for (let k = 0; k < 6; k++) { const q = b.near[i * 6 + k]; if (q < 0) b.rim[i] = 1; else if (b.plate[q] !== b.plate[i]) edge = true } if (edge || b.rim[i]) { b.deep[i] = 1; ring.push(i) } }
  for (let d = 2; ring.length; d++) { const next = []; for (const i of ring) for (let k = 0; k < 6; k++) { const q = b.near[i * 6 + k]; if (q >= 0 && !b.deep[q]) { b.deep[q] = d; next.push(q) } } ring = next }
  return (board = b)
}
/** Verilen yere en yakın iğne (yoksa −1) */
export function at(b, x, y) {
  const r = Math.round((y - Y0) / ROW), c = Math.round((x - X0) / PITCH - (r & 1) / 2)
  return r < 0 || c < 0 || r >= ROWS || c >= COLS ? -1 : b.grid[r * COLS + c]
}
/** Bir noktanın çevresindeki iğneler: each(i, uzaklık, dx, dy) */
export function around(b, x, y, R, each) {
  const r0 = Math.max(0, Math.ceil((y - R - Y0) / ROW)), r1 = Math.min(ROWS - 1, Math.floor((y + R - Y0) / ROW)), c0 = Math.max(0, Math.floor((x - R - X0) / PITCH) - 1), c1 = Math.min(COLS - 1, Math.ceil((x + R - X0) / PITCH))
  for (let r = r0; r <= r1; r++) for (let c = c0; c <= c1; c++) {
    const i = b.grid[r * COLS + c]
    if (i < 0) continue
    const dx = b.px[i] - x, dy = b.py[i] - y, d = Math.sqrt(dx * dx + dy * dy)
    if (d <= R) each(i, d, dx, dy)
  }
}
/** Işığa doğru komşular: gölge araması (iğne × 6 adım) */
export const STEPS = [1, 2, 3.4, 5.2, 7.6, 11]
export const sunward = (b, [sx, sy]) => Int32Array.from({ length: b.n * STEPS.length }, (_, k) => { const i = (k / STEPS.length) | 0, d = STEPS[k % STEPS.length] * PITCH; return at(b, b.px[i] + sx * d, b.py[i] + sy * d) })
