// Izgarada eş yükselti: lekelerin ve katların kenarı buradan çıkar. three istemez; düz harita da 3B sahne de kullanır.
import { flat } from "./geo.js"
import { PATCHES } from "./styles.js"

const blobs = (kind) => PATCHES[kind].map(([x, y, w, h]) => { const c = flat([x, y]), up = flat([x, Math.min(82, y + h)]); return [c[0], c[1], w, Math.abs(up[1] - c[1])] })
export const SPOTS = { 1: blobs(1), 2: blobs(2), 3: blobs(3) }
/** Noktanın lekedeki payı: 0,5 kenar. Kenar hafif dalgalıdır, cetvelle çizilmiş gibi durmaz */
export const blobAt = (list, x, y) => { let f = 0.1 * Math.sin(x * 0.31 + y * 0.17) * Math.cos(y * 0.37 - x * 0.11) + 0.05 * Math.sin(x * 0.9 - y * 0.7); for (const [cx, cy, w, h] of list) { const a = (x - cx) / w, b = (y - cy) / h, d = a * a + b * b; if (d < 7) f += Math.exp(-d * 0.69) } return f }
/** [x0, y0, x1, y1] kutusunda adımı s olan ızgara: f(x, y) değerleri */
export function field([x0, y0, x1, y1], s, f) { const nx = Math.ceil((x1 - x0) / s) + 1, ny = Math.ceil((y1 - y0) / s) + 1, v = new Float32Array(nx * ny); for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) v[j * nx + i] = f(x0 + i * s, y0 + j * s, i, j, nx); return { x0, y0, s, nx, ny, v } }
const P = [[0, 0], [1, 0], [1, 1], [0, 1]]
/** Değeri t'yi geçen bölge: face(köşeler) her parça, edge(a, b) kenar çizgisi. Dolu hücreler satır boyunca birleşir */
export function region({ x0, y0, s, nx, ny, v }, t, face, edge = () => {}) {
  for (let j = 0; j < ny - 1; j++) {
    let run = -1
    for (let i = 0; i < nx; i++) {
      const q = i < nx - 1 ? P.map(([a, b]) => v[(j + b) * nx + i + a]) : [-9, -9, -9, -9], n = q.reduce((a, e) => a + (e > t), 0)
      if (n === 4) { if (run < 0) run = i; continue }
      if (run >= 0) { const a = x0 + run * s, b = x0 + i * s, c = y0 + j * s; face([[a, c], [b, c], [b, c + s], [a, c + s]]); run = -1 }
      if (!n) continue
      const poly = [], at = (k) => [x0 + (i + P[k][0]) * s, y0 + (j + P[k][1]) * s]; let out = null, first = null
      for (let k = 0; k < 4; k++) {
        const m = (k + 1) % 4, a = at(k), b = at(m)
        if (q[k] > t) poly.push(a)
        if (q[k] > t === q[m] > t) continue
        const e = (t - q[k]) / (q[m] - q[k]), c = [a[0] + (b[0] - a[0]) * e, a[1] + (b[1] - a[1]) * e]; poly.push(c)
        if (q[k] > t) out = c; else if (out) { edge(out, c); out = null } else first = c
      }
      if (out && first) edge(out, first)
      face(poly)
    }
  }
}
