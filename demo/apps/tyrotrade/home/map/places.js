// Olay yerlerinin dekoru: liman, konteyner sahası, sınır kapısı, havalimanı, demiryolu aktarması. Duran her şey tek örgüde (Kit); taşıtlar ayrı.
// Birim keyfi, zemin y=0 (su) ya da y=0 (saha). Dönen: { still, water, cars, ring, path, dock, marks, cam, ground }
//   cars: [{ id?, mode, coat, load, x, y, z, turn (derece), L }] · marks: etiket yerleri { us, why, other } · path: önerilen yol [[x, z]…]
import { CylinderGeometry, Matrix4, SphereGeometry } from "three"
import { Kit, S } from "./models.js"

const R = (i) => { const v = Math.sin(i * 91.7) * 43758.5453; return v - Math.floor(v) }, BOXES = ["#1f6fb2", "#d9532b", "#eab038", "#2a9d78", "#d9dfe5", "#8b2f3c", "#274b6d"]
const conc = "#d3d7d5", asf = "#8b949b", yellow = "#f0b429", steel = "#1b6fc2", white = "#f1f4f5", dark = "#26323c", flat = { r: 0.92 }
const pile = (K, c, x, y, z, L = 1.02, h = 0.42, ry = 0) => K.box(c, S.kont, L, h, h * 0.98, x, y, z, 0.02, ry)
/** Kutu yığını: n sıra, m derin */
const stacks = (K, x, y, z, n, m, top, { L = 1.02, h = 0.42, seed = 0 } = {}) => { for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) for (let k = 0; k < 1 + Math.floor(R(i * 7 + j * 3 + seed) * top); k++) pile(K, BOXES[Math.floor(R(i * 13 + j * 31 + k * 7 + seed) * 7)], x + i * (L + 0.13), y + k * (h + 0.01), z - j * (h + 0.14), L, h) }
/** Rıhtım vinci; kol +z yönüne uzanır */
function crane(K, x, y, z, k = 1, c = steel) {
  const P = (a, b, d) => [x + a * k, y + b * k, z + d * k], rod = (a, b, r, n = 8) => K.rod(c, S.boya, P(...a), P(...b), r * k, n)
  for (const a of [-0.75, 0.75]) { for (const b of [-0.8, 0.8]) { rod([a, 0.1, b], [a, 3.1, b], 0.06); K.box(dark, S.mat, 0.3 * k, 0.14 * k, 0.2 * k, ...P(a, 0, b), 0.03) } rod([a, 1.5, -0.8], [a, 1.5, 0.8], 0.045); rod([a, 0.1, -0.8], [a, 1.5, 0.8], 0.03); const q = a * 0.55; rod([q, 3.1, -1.6], [q, 3.1, 4.3], 0.06); rod([q, 4.5, 0.6], [q, 3.1, 4.1], 0.022); rod([q, 4.5, 0.6], [q, 3.1, -1.5], 0.022); rod([a, 3.1, 0.8], [q, 4.5, 0.6], 0.045); rod([a, 3.1, -0.8], [q, 4.5, 0.6], 0.03) }
  for (const b of [-0.8, 0.8]) rod([-0.75, 3.1, b], [0.75, 3.1, b], 0.06); for (let i = 0; i < 9; i++) rod([-0.41, 3.1, -1.5 + i * 0.72], [0.41, 3.1, -1.5 + i * 0.72], 0.022, 5)
  K.box(white, S.boya, 0.9 * k, 0.5 * k, 0.9 * k, ...P(0, 3.12, -1), 0.05); K.box(dark, S.cam, 0.36 * k, 0.3 * k, 0.36 * k, ...P(0, 2.74, 1.9), 0.04); for (const a of [-0.1, 0.1]) rod([a, 2.74, 2.6], [a, 1.6, 2.6], 0.01, 4); K.box(yellow, S.boya, 0.5 * k, 0.05 * k, 0.2 * k, ...P(0, 1.55, 2.6), 0.01)
}
const lamp = (K, x, y, z, h = 2.6) => { K.rod("#9aa5ad", S.boya, [x, y, z], [x, y + h, z], 0.035, 6); K.box("#fff3d6", S.isik, 0.34, 0.05, 0.12, x + 0.14, y + h, z, 0.02) }
const silo = (K, x, y, z, r = 0.72, h = 2.5) => { K.cyl(white, { r: 0.42 }, r, h, x, y, z, r, 40); K.cyl("#dfe5e8", { r: 0.42 }, r * 1.03, 0.32, x, y + h, z, 0.12, 40); for (const k of [0.3, 0.62]) K.cyl("#dde3e6", { r: 0.42 }, r * 1.012, 0.04, x, y + h * k, z, r * 1.012, 40) }
function house(K, x, y, z, w, h, d, c = steel) { // alçak bina: cam şerit, renkli saçak, kapı
  K.box("#e8ecee", { r: 0.7 }, w, h, d, x, y, z, 0.05); K.box(c, S.boya, w + 0.06, h * 0.14, d + 0.06, x, y + h * 0.86, z, 0.02); K.box("#22384a", S.cam, w * 0.86, h * 0.28, 0.03, x, y + h * 0.46, z + d / 2 + 0.005); for (let i = 1; i < 8; i++) K.box("#e8ecee", S.boya, 0.04, h * 0.28, 0.04, x - w * 0.43 + (w * 0.86 * i) / 8, y + h * 0.46, z + d / 2 + 0.01); K.box("#31485b", S.cam, w * 0.1, h * 0.36, 0.03, x, y, z + d / 2 + 0.008)
}
function hall(K, x, y, z, w, h, d, doors, c = steel) { // depo: kepenkler
  K.box("#e6eaec", { r: 0.62, k: 2 }, w, h, d, x, y, z, 0.05); K.box(c, S.boya, w + 0.05, h * 0.16, d + 0.05, x, y + h * 0.8, z, 0.03); for (let i = 0; i < doors; i++) { const q = x - w / 2 + (w / doors) * (i + 0.5); K.box(i % 3 === 1 ? "#33414c" : "#aeb8bf", { r: 0.6 }, (w / doors) * 0.64, h * 0.58, 0.04, q, y, z + d / 2 + 0.01, 0.01) }
}
const tree = (K, x, y, z, k = 1) => { K.cyl("#6b5340", flat, 0.05 * k, 0.4 * k, x, y, z, 0.04 * k, 6); K.cyl(R(x * 3 + z) > 0.5 ? "#5f8f55" : "#4f7f4c", flat, 0.42 * k, 0.75 * k, x, y + 0.3 * k, z, 0.2 * k, 9); K.cyl("#6c9c5e", flat, 0.32 * k, 0.6 * k, x, y + 0.82 * k, z, 0.02, 9) }
const dash = (K, x0, x1, z, y, c = white, w = 0.05, on = 0.5, off = 0.5) => { for (let x = x0; x < x1; x += on + off) K.box(c, flat, on, 0.012, w, x + on / 2, y, z) }

/** Dökme yük limanı. why: neden bekliyor (Berth, Documents, Receiver) · others: aynı yerde bekleyenler */
function port({ us, others, why, tint = 0 }) {
  const K = new Kit(), full = why === "Receiver", paper = why === "Documents", busy = why === "Berth" || !why, c = [steel, "#d9652b", "#2b8f78", "#c43d36"][tint % 4]
  K.box(conc, flat, 44, 1, 9, 6, -0.55, -8.6, 0.05).box(asf, flat, 43.6, 0.03, 7, 6, 0.45, -9.2).box(yellow, flat, 44, 0.03, 0.09, 6, 0.455, -4.3).box("#b9c0c3", flat, 44, 0.16, 0.16, 6, 0.3, -4.12)
  K.box(conc, flat, 2.6, 1, 7.4, 8.4, -0.55, -1.2, 0.05); for (const x of [7.25, 9.55]) K.box(yellow, flat, 0.07, 0.03, 7.2, x, 0.455, -1.1)
  for (let i = 0; i < 30; i++) { const x = -14 + i * 1.3; if (Math.abs(x - 8.4) < 1.5) continue; K.cyl(dark, S.mat, 0.09, 0.14, x, 0.45, -4.2, 0.06, 12); K.box("#1e262d", S.lastik, 0.2, 0.42, 0.1, x + 0.65, -0.1, -4.05, 0.04) }
  for (const z of [-6.15, -4.7]) K.box("#6e777e", S.metal, 30, 0.02, 0.06, 6, 0.462, z)
  for (const x of full ? [1.4] : [-2.4, 2.6]) crane(K, x, 0.45, -5.45, 1, c); crane(K, 14.4, 0.45, -5.45, 1, c); crane(K, 18.4, 0.45, -5.45, 1, c)
  if (paper) { // kapalı ambarlar ve kubbe depolar
    hall(K, -6.2, 0.45, -9.6, 6.2, 2, 3, 5, c); hall(K, 0.9, 0.45, -9.9, 5.6, 1.6, 2.6, 4, c); for (const x of [-12.4, 4.9]) K.put(dome(1.5), white, { r: 0.45 }, at(x, 0.45, -10.6))
  } else { const R0 = full ? 1.02 : 0.72, H = full ? 3.1 : 2.5, n = full ? 5 : 7, gap = R0 * 2.25; for (let i = 0; i < n; i++) for (let k = 0; k < 2; k++) silo(K, -7.4 + i * gap, 0.45, -9 - k * gap * 0.96, R0, H); K.box("#c7ced3", S.boya, n * gap + 0.4, 0.2, 0.34, -7.4 + ((n - 1) * gap) / 2, H + 0.95, -9 - gap * 0.48, 0.04); for (const q of [0, 0.5, 1]) K.rod("#aeb8bf", S.boya, [-8 + q * n * gap, 0.45, -9 - gap * 0.48], [-8 + q * n * gap, H + 1, -9 - gap * 0.48], 0.06); K.rod("#c7ced3", S.boya, [-7.4 + n * gap - 0.6, H + 1.05, -9 - gap * 0.48], [-7.4 + n * gap + 1.6, 0.9, -7.2], 0.09) }
  house(K, 7.1, 0.45, -8.6, 2.9, 1.15, 1.5, c); stacks(K, 11.4, 0.46, -7.6, 8, 6, 4); hall(K, 23.5, 0.45, -9.4, 5.4, 1.8, 2.6, 5); for (const x of [-9.5, -4.6, 0.2, 5, 10.2, 16.4]) lamp(K, x, 0.45, -6.9)
  const L = 8.6, cars = [{ id: "us", ...us, x: -1.4, z: 4.2, turn: -9, L }, ...others.slice(0, 2).map((o, i) => ({ id: o.id, ...o, x: 9.8 + i * 6.5, z: 4.9 - i * 3.6, turn: -15 - i * 8, L: 6.9 })), { mode: "box", coat: 1, load: "#eab038", x: 15.8, z: -3.1, turn: 180, L: 9 },
    { mode: "truck", coat: 0, load: "#d6452b", x: -0.2, y: 0.47, z: -6.95, turn: 0, L: 1.3 }, { mode: "truck", coat: 1, load: "#1b6fc2", x: 4.1, y: 0.47, z: -7.05, turn: 180, L: 1.3, go: [9, -9] }, { mode: "truck", coat: 2, load: "#12806f", x: 8.4, y: 0.47, z: 0.9, turn: -90, L: 1.3 }]
  if (busy) cars.push({ id: "busy", mode: "ship", coat: 1, load: "#8fa37a", x: -0.2, z: -3.3, turn: 0, L: 7.8 })
  return { still: K, water: "all", cars, ring: { x: -1.4, z: 4.2, a: 5.1, b: 1.9, turn: -9 }, dock: { x: -0.2, z: -3.25, turn: 0 }, path: [[3.2, 3.2], [4.9, 2], [5.3, 0.3], [4.3, -1.1], [2.4, -1.7]],
    marks: { us: [-1.9, 2.5, 4.2], why: busy ? [-0.2, 1.9, -3.3] : full ? [-2.8, 4.9, -9.6] : paper ? [7.1, 1.9, -8.6] : null, other: [9.9, 1.7, 4.9] }, cam: { at: [-5.4, 13.2, 29.6], to: [1.6, 0.9, -1.4] } }
}
/** Konteyner sahası: gümrük muayene alanında bekleyen kutular */
function yard({ us, n }) {
  const K = new Kit(), B = { L: 2.1, h: 0.5 }
  K.box(asf, flat, 90, 1, 40, 0, -1, 9.5).box(conc, flat, 90, 1.02, 3.4, 0, -1, -11.9).box(yellow, flat, 90, 0.02, 0.1, 0, 0.02, -13.2); for (const z of [-12.7, -10.9]) K.box("#6e777e", S.metal, 60, 0.02, 0.07, 0, 0.02, z)
  for (const x of [-9, -2.4, 4.2, 14]) crane(K, x, 0.02, -11.8, 1.25)
  for (const [x, s] of [[-13.4, 3], [-4.2, 8], [5, 13]]) stacks(K, x, 0.01, -4.6, 4, 6, 4, { ...B, seed: s })
  // sahadaki köprülü vinç
  for (const x of [-4.95, -2.9]) { for (const z of [-8.8, -3.9]) { K.rod(yellow, S.boya, [x, 0.1, z], [x, 3.5, z], 0.09); K.box(dark, S.lastik, 0.5, 0.3, 0.24, x, 0, z, 0.08) } K.rod(yellow, S.boya, [x, 3.5, -9.2], [x, 3.5, -3.5], 0.11) } for (const z of [-8.8, -3.9]) K.rod(yellow, S.boya, [-4.95, 0.5, z], [-2.9, 0.5, z], 0.05); K.box(white, S.boya, 2.3, 0.3, 0.6, -3.92, 3.45, -5.6, 0.05); for (const x of [-4.5, -3.3]) K.rod(dark, S.boya, [x, 3.4, -5.6], [x, 2.75, -5.6], 0.012, 4); pile(K, "#eab038", -3.92, 2.25, -5.6, B.L, B.h)
  // muayene alanı
  const w = Math.max(4.6, Math.ceil(n / 2) * 2.5 + 0.6), x0 = -0.6; for (const z of [0.3, 4.3]) K.box(yellow, flat, w + 1.2, 0.014, 0.08, x0, 0, z); for (const x of [x0 - w / 2 - 0.6, x0 + w / 2 + 0.6]) K.box(yellow, flat, 0.08, 0.014, 4, x, 0, 2.3); for (let i = 0; i < 14; i++) K.box(yellow, flat, 0.9, 0.012, 0.06, x0 - w / 2 - 0.3 + i * ((w + 0.6) / 13), 0, 2.3, 0, 0.9)
  const N = Math.min(6, Math.max(1, n)), row = Math.ceil(N / 2); for (let i = 0; i < N; i++) { const r = i % row, x = x0 - ((row - 1) * 2.42) / 2 + r * 2.42, z = i < row ? 3.15 : 1.5; K.box("#1577c2", S.kont, B.L, B.h * 1.04, B.h, x, 0.02, z, 0.02); K.box(us.load, S.boya, B.L * 0.3, B.h * 0.36, 0.012, x - 0.42, 0.24, z + B.h / 2 + 0.004); for (const d of [-0.12, 0.12]) K.rod("#dfe6ea", S.metal, [x + B.L / 2 + 0.01, 0.06, z + d], [x + B.L / 2 + 0.01, 0.5, z + d], 0.012, 4) }
  house(K, x0 + w / 2 + 3.3, 0, -1.3, 3.1, 1.25, 1.5); K.rod(white, S.boya, [x0 + w / 2 + 1.3, 0.55, 1.2], [x0 + w / 2 + 1.3, 0.55, 3.6], 0.045); K.box("#d9412f", S.boya, 0.2, 0.62, 0.2, x0 + w / 2 + 1.3, 0, 1.1, 0.03); for (const x of [-12, -4, 5.6, 14]) lamp(K, x, 0, -0.4, 3)
  return { still: K, water: "far", cars: [{ mode: "box", coat: 0, load: "#eab038", x: 1.6, y: -0.6, z: -15.3, turn: 0, L: 19 }, { mode: "truck", coat: 1, load: "#1b6fc2", x: x0 + w / 2 + 4.3, z: 3.2, turn: 0, L: 2.9 }, { mode: "truck", coat: 0, load: "#d6452b", x: -9.5, z: -0.9, turn: 0, L: 2.9, go: [-22, 20] }],
    ring: { x: x0, z: 2.3, a: w / 2 + 1.25, b: 2.3, turn: 0 }, path: [[x0 + w / 2 + 0.2, 2.4], [x0 + w / 2 + 1.2, 2.5], [x0 + w / 2 + 2.4, 2.9]], marks: { us: [x0, 1.15, 2.2], why: [x0 + w / 2 + 3.3, 1.75, -1.3] }, cam: { at: [-4.6, 11.4, 22.6], to: [1.9, 0.5, -1.4] } }
}
/** Sınır kapısı: kuyruk, peronlar, kulübeler */
function gate() {
  const K = new Kit(), lanes = [3.1, 1.75, 0.4, -0.95]
  K.box("#a9bd86", flat, 160, 1, 120, 0, -1.02, 0).box(asf, flat, 160, 0.03, 9.4, 0, -0.02, -0.2).box("#c9cec9", flat, 160, 0.05, 0.5, 0, -0.02, 4.75).box("#c9cec9", flat, 160, 0.05, 0.5, 0, -0.02, -5.15).box("#c7b98f", flat, 160, 0.05, 0.5, 0, -0.01, -1.85)
  for (const z of [2.42, 1.07, -0.28]) dash(K, -40, 40, z, 0.012); for (const z of [3.85, -1.5]) K.box(white, flat, 160, 0.012, 0.06, 0, 0.01, z); dash(K, -40, 40, -3.35, 0.012)
  // çatı ve kulübeler
  for (const x of [6.6, 9.8]) for (const z of [3.85, -1.75, -5]) K.rod(white, S.boya, [x, 0, z], [x, 2.15, z], 0.09); K.box(white, S.boya, 4.6, 0.24, 10.2, 8.2, 2.15, -0.55, 0.08); K.box(steel, S.boya, 4.66, 0.1, 10.26, 8.2, 2.2, -0.55, 0.03)
  for (const z of [2.42, 1.07, -0.28]) { K.box(conc, flat, 3.6, 0.1, 0.34, 8, 0, z, 0.04); K.box("#e8ecee", S.boya, 0.9, 0.85, 0.34, 8.3, 0.1, z, 0.04); K.box("#22384a", S.cam, 0.7, 0.34, 0.36, 8.3, 0.46, z) }
  lanes.forEach((z, i) => { K.box("#d9412f", S.boya, 0.14, 0.5, 0.14, 7, 0, z - 0.56, 0.03); if (i === 1) K.rod(white, S.boya, [7, 0.46, z - 0.5], [7, 1.55, z - 0.1], 0.035); else K.rod(white, S.boya, [7, 0.46, z - 0.5], [7, 0.46, z + 0.55], 0.035); K.box(i === 1 ? "#19c37d" : "#f0463a", S.isik, 0.06, 0.16, 0.34, 5.86, 2.2, z, 0.02) })
  house(K, 8.6, 0, -8.6, 7.4, 1.5, 2.4); hall(K, -3, 0, -9.4, 7, 1.5, 2.6, 6, "#12806f"); for (const x of [-14, -8, -2, 3.4, 13]) { lamp(K, x, 0, 4.8, 2.8); lamp(K, x + 1, 0, -5.2, 2.8) }
  for (let i = 0; i < 90; i++) { const x = -34 + R(i) * 74, z = i % 4 ? -11.5 - R(i + 9) * 16 : 6.2 + R(i + 9) * 3.4; if (i % 4 === 0 && x > -13 && x < 10) continue; tree(K, x, 0, z, 0.8 + R(i + 4) * 0.9) }
  const L = 3.1, q = [[0, 0, 4.2], [0, 1, 0.5], [0, 2, -6.9], [0, 0, -10.6], [1, 2, -14.3], [2, 1, 4.1], [2, 0, 0.4], [2, 2, -3.3], [2, 1, -7], [3, 0, 4.2], [3, 2, 0.5]]
  return { still: K, cars: [{ id: "us", mode: "truck", x: -3.2, z: lanes[0], turn: 0, L }, ...q.map(([i, coat, x], k) => ({ mode: "truck", coat, load: ["#d6452b", "#1b6fc2", "#12806f"][coat], x, z: lanes[i], turn: 0, L, lite: k > 5 })), { mode: "truck", coat: 1, load: "#1b6fc2", x: -4, z: -2.6, turn: 180, L, go: [30, -30] }, { mode: "truck", coat: 2, load: "#12806f", x: 14, z: -4.2, turn: 180, L, go: [34, -28], lag: 0.45 }],
    ring: { x: -3.2, z: lanes[0], a: 2.3, b: 1.02, turn: 0 }, path: [[-1.3, 2.9], [-0.3, 2.2], [0.9, 1.8], [2.6, 1.75], [4.4, 1.75], [5.8, 1.75]], marks: { us: [-3.4, 1.35, 3.1], why: [8.2, 2.75, 0.4] }, cam: { at: [-6.2, 9.8, 22.4], to: [1.5, 0.6, -0.9] } }
}
/** Havalimanı apronu: kargo uçağı, yanında bekleyen paletler */
function apron({ us }) {
  const K = new Kit(), L = 13, y = L * 0.135
  K.box("#a9bd86", flat, 200, 1, 140, 0, -1.04, -20).box("#c3c9cb", flat, 120, 0.04, 26, 0, -0.03, 0).box(asf, flat, 200, 0.03, 7, 0, -0.03, 18); for (let i = 0; i < 16; i++) K.box("#b3babd", flat, 0.03, 0.006, 26, -38 + i * 5, 0.01, 0); for (const z of [-7, -2, 3, 8]) K.box("#b3babd", flat, 120, 0.006, 0.03, 0, 0.01, z)
  K.box(yellow, flat, 30, 0.012, 0.1, -6, 0.012, -1.4); K.box("#d9412f", flat, 17, 0.012, 0.07, 0.3, 0.012, 5.9).box("#d9412f", flat, 17, 0.012, 0.07, 0.3, 0.012, -8.6)
  hall(K, 3, 0, -13.6, 22, 3.1, 4.4, 9); house(K, -13.5, 0, -12.6, 6, 1.8, 3); K.cyl(white, { r: 0.5 }, 0.55, 5.4, 18.5, 0, -14, 0.42, 24); K.cyl("#22384a", S.cam, 0.85, 0.75, 18.5, 5.4, -14, 1.15, 12); K.cyl(white, S.boya, 1.2, 0.16, 18.5, 6.15, -14, 1, 12)
  // iniş takımı
  for (const [x, z, r] of [[4.7, 0, 0.2], [-0.5, 0.75, 0.27], [-0.5, -0.75, 0.27]]) { K.rod("#aeb8bf", S.metal, [x, r, z - 1.4], [x, y, z - 1.4], 0.06); for (const d of [-0.13, 0.13]) for (const e of x > 0 ? [0] : [-0.3, 0.3]) K.put(wheel(r), "#1d242b", S.lastik, at(x + e, r, z - 1.4 + d)) }
  // yükleyici, römork ve bizim paletler
  K.box(yellow, S.boya, 2.4, 0.2, 1.2, 1.4, 1.05, 1.15, 0.04); for (const x of [0.5, 2.3]) { K.rod(dark, S.boya, [x, 0.15, 0.7], [x + 0.5 * (x > 1 ? -1 : 1), 1.05, 0.7], 0.05); K.rod(dark, S.boya, [x, 0.15, 1.6], [x + 0.5 * (x > 1 ? -1 : 1), 1.05, 1.6], 0.05) } K.box(dark, S.mat, 2.6, 0.2, 1.3, 1.4, 0.06, 1.15, 0.05)
  const P = [[5.2, 4.2], [6.75, 4.2], [5.2, 2.9], [6.75, 2.9]]; P.forEach(([x, z], i) => { K.box("#8f6b45", flat, 1.2, 0.1, 1, x, 0.02, z, 0.01); K.box(i === 3 ? "#e8edf0" : us.load, { r: 0.32, k: 2 }, 1.08, i % 2 ? 0.72 : 0.9, 0.88, x, 0.12, z, 0.07); K.box("#f1f4f5", S.boya, 1.1, 0.05, 0.9, x, 0.44, z, 0.02) })
  for (const x of [-9, -3, 3, 9, 15]) lamp(K, x, 0, -10.6, 3.6); for (let i = 0; i < 50; i++) tree(K, -46 + R(i) * 96, 0, -19 - R(i + 7) * 12, 1 + R(i + 2))
  return { still: K, cars: [{ mode: "air", ...us, x: 0, y, z: -1.4, turn: 0, L }, { mode: "truck", coat: 1, load: "#1b6fc2", x: 11.6, z: 3.5, turn: 0, L: 3.2 }, { mode: "air", coat: 2, load: "#fff", x: -19, y, z: -4, turn: -24, L, lite: true }, { mode: "truck", coat: 2, load: "#12806f", x: 9, z: -9.6, turn: 180, L: 3.2, go: [26, -26] }],
    ring: { x: 5.98, z: 3.55, a: 2.25, b: 1.75, turn: 0 }, path: [[7.9, 3.55], [8.8, 3.5], [9.7, 3.5]], marks: { us: [6, 1.5, 3.5], why: [3, 3.6, -11.4] }, cam: { at: [-2.6, 10.8, 24.6], to: [4.3, 0.8, -1.2] } }
}
/** Demiryolu aktarması: iki hat, üstünde köprülü vinç */
function siding() {
  const K = new Kit(); K.box("#a9bd86", flat, 200, 1, 120, 0, -1.06, 0).box("#b9b1a4", flat, 200, 0.06, 7.6, 0, -0.06, 0.9).box(asf, flat, 120, 0.05, 6, 0, -0.05, -6)
  for (const z of [3, 0.9, -1.2]) { for (let i = 0; i < 90; i++) K.box("#7d6c5b", flat, 0.14, 0.05, 1.05, -27 + i * 0.6, 0, z); for (const d of [-0.3, 0.3]) K.box("#8d969c", S.metal, 54, 0.07, 0.05, 0, 0.05, z + d) }
  for (const x of [1.6, 5.4]) { for (const z of [-8.4, 4.4]) K.rod(yellow, S.boya, [x, 0, z], [x, 3.6, z], 0.12); K.rod(yellow, S.boya, [x, 3.6, -9.4], [x, 3.6, 5.4], 0.15) } K.box(white, S.boya, 4, 0.34, 0.8, 3.5, 3.6, -2.8, 0.05); pile(K, "#eab038", 3.5, 2.4, -2.8, 1.7, 0.46); stacks(K, -14, 0, -5, 11, 5, 3, { L: 1.7, h: 0.46, seed: 5 }); house(K, 12, 0, -5.6, 4.4, 1.5, 2); for (const x of [-9, -2, 8]) lamp(K, x, 0, 4.9, 3)
  for (let i = 0; i < 60; i++) tree(K, -40 + R(i) * 84, 0, -12 - R(i + 9) * 14, 1 + R(i + 4) * 0.8)
  return { still: K, cars: [{ id: "us", mode: "rail", x: -1.6, y: 0.1, z: 3, turn: 0, L: 11 }, { mode: "rail", coat: 1, load: "#d9532b", x: 7, y: 0.1, z: 0.9, turn: 0, L: 11 }], ring: { x: -1.6, z: 3, a: 6.1, b: 0.95, turn: 0 }, path: [[4.8, 3], [6.2, 3], [8, 3], [10, 3]], marks: { us: [-1.6, 1.3, 3], why: [12, 2, -5.6] }, cam: { at: [-4.4, 9.8, 22], to: [1.8, 0.5, -0.8] } }
}
const dome = (r) => new SphereGeometry(r, 36, 14, 0, Math.PI * 2, 0, Math.PI / 2)
const wheel = (r) => new CylinderGeometry(r, r, 0.14, 20).rotateX(Math.PI / 2), at = (x, y, z) => new Matrix4().makeTranslation(x, y, z)

const BUILD = { ship: port, box: yard, truck: gate, air: apron, rail: siding }
export const placeOf = (spec) => BUILD[spec.mode](spec)
