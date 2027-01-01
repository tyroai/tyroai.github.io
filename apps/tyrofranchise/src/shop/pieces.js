// Eksik parçalar: bayisiz il levhada delik, aday o ilin parçası. Parça adım ilerledikçe alçalır; altından vuran ışık uyum puanıdır.
// Bayisi olan ilde yeni ilçe açan aday küçük bir yuvarlak tapadır.
import { SHAPES } from "@/state/index.js"
import { pathOf } from "./relief.js"

const SLANT = 0.42, TAU = Math.PI * 2
const size = (k) => Math.max(0.4, Math.min(1.25, k / 74))
/** Yükseklik: kalan adım. Başvuru en yüksekte asılı, eğitimdeki neredeyse oturmuş */
const liftOf = (stage, k) => (6 + (4 - stage) * 7.5) * size(k)

/** Üst üste binen yerleri açar: nokta kendi yerine bağlı kalır ama komşusunu örtmez */
function relax(pts, gap) {
  for (let n = 0; n < 60; n++) for (let i = 0; i < pts.length; i++) {
    const a = pts[i]; for (let j = i + 1; j < pts.length; j++) { const b = pts[j], dx = b.x - a.x || 0.1, dy = b.y - a.y, d = Math.hypot(dx, dy); if (d >= gap) continue; const p = (gap - d) / d / 2; a.x -= dx * p; a.y -= dy * p; b.x += dx * p; b.y += dy * p }
    a.x += (a.x0 - a.x) * 0.02; a.y += (a.y0 - a.y) * 0.02
  }
  return pts
}
/** → [{ key, path, box, lift: [dx, dy], glow 0-1, pad, list: [{ c, x, y, x0, y0 }] }] kuzeyden güneye */
export function piecesOf(list, rows, m) {
  const empty = new Set(rows.filter((r) => r.empty).map((r) => r.plate)), s = size(m.k), R = Math.max(11, 25 * s)
  const pts = relax(list.map((c) => ({ c, x: m.x(c.lon), y: m.y(c.lat), x0: m.x(c.lon), y0: m.y(c.lat), pad: !empty.has(c.plate) })), m.k < 40 ? 27 : 44), by = new Map()
  for (const p of pts) { const key = p.pad ? p.c.id : p.c.plate; by.has(key) ? by.get(key).push(p) : by.set(key, [p]) }
  return [...by].map(([key, l]) => {
    const pad = l[0].pad, lift = liftOf(Math.max(...l.map((p) => p.c.stage)), m.k), top = Math.max(...l.map((p) => p.c.fit.score)); let path, box
    if (pad) { const [p] = l; path = new Path2D(); path.ellipse(p.x, p.y - R * 0.14, R, R * 0.62, 0, 0, TAU); box = [p.x - R, p.y - R * 0.76, p.x + R, p.y + R * 0.48] } else { const sh = SHAPES.find((x) => x.plate === key), [a, b, c, d] = sh.box; path = pathOf(sh, m); box = [m.x(a), m.y(d), m.x(c), m.y(b)] }
    return { key: String(key), path, box, pad, lift: [-SLANT * lift * 0.7, -lift], glow: top / 100, thick: Math.max(3, 7 * s), list: l }
  }).sort((a, b) => a.box[3] - b.box[3])
}
const SKIN = {
  light: { a: "#ffffff", b: "#ebe8f0", edge: [[196, 192, 208], [150, 145, 168]], rim: "rgba(40,34,62,.34)", shine: "#ffffff", hole: "#5b5470", cast: "rgba(24,20,44,", thread: "rgba(40,34,62,.5)" },
  dark: { a: "#666374", b: "#413e4c", edge: [[44, 41, 53], [20, 18, 25]], rim: "rgba(0,0,0,.6)", shine: "rgba(255,255,255,.42)", hole: "#050408", cast: "rgba(0,0,0,", thread: "rgba(255,255,255,.4)" },
}
const shift = (path, dx, dy) => { const p = new Path2D(); p.addPath(path, new DOMMatrix().translate(dx, dy)); return p }

/** Durağan alt katman: deliğin dibindeki ışık, parçaya yükselen huzme, parçanın gölgesi */
export function paintUnder(g, w, h, pieces, theme, L, dpr) {
  const t = SKIN[theme] ?? SKIN.light, dark = theme === "dark"
  g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, w, h)
  for (const q of pieces) {
    const [a, b, c, d] = q.box, cx = (a + c) / 2, cy = (b + d) / 2, r = Math.max(c - a, d - b) * (q.pad ? 1.3 : 0.72), up = -q.lift[1], v = 0.3 + q.glow * 0.7
    if (q.pad) { g.save(); g.clip(q.path); g.fillStyle = t.hole; g.fill(q.path); g.restore() }
    for (const p of q.list) if (Math.hypot(p.x - p.x0, p.y - p.y0) > 5) { g.strokeStyle = t.thread; g.lineWidth = 1; g.beginPath(); g.moveTo(p.x, p.y); g.lineTo(p.x0, p.y0); g.stroke(); g.fillStyle = `rgb(${L.core})`; g.beginPath(); g.arc(p.x0, p.y0, 2, 0, TAU); g.fill() }
    // ışık sol üstten: gölge sağ alta, yükseldikçe yumuşar
    g.save(); g.shadowColor = `${t.cast}${dark ? 0.7 : 0.34})`; g.shadowBlur = (5 + up * 0.7) * dpr; g.shadowOffsetX = (9000 + up * 0.5) * dpr; g.shadowOffsetY = up * 0.55 * dpr; g.fillStyle = "#000"; g.fill(shift(q.path, -9000, 0)); g.restore()
    g.save(); g.clip(q.path); const f = g.createRadialGradient(cx, cy, 0, cx, cy, r); f.addColorStop(0, `rgba(${L.hot},${v})`); f.addColorStop(0.5, `rgba(${L.hi},${v})`); f.addColorStop(1, `rgba(${dark ? L.core : L.deep},${v * 0.9})`); g.fillStyle = f; g.fillRect(a - 4, b - 4, c - a + 8, d - b + 8); g.restore()
    // dışa taşan ışık
    g.save(); g.shadowColor = `rgba(${L.hi},${v * (dark ? 0.9 : 0.6)})`; g.shadowBlur = (10 + up) * dpr; g.shadowOffsetX = 9000 * dpr; g.fillStyle = "#000"; g.fill(shift(q.path, -9000, -up * 0.4)); g.restore()
    // huzme: delikten parçaya kadar yükselen hacim
    if (dark) g.globalCompositeOperation = "lighter"
    const n = Math.ceil(up / 1.5); for (let i = 1; i <= n; i++) { const k = i / n; g.fillStyle = `rgba(${L.hi},${(dark ? 0.085 : 0.13) * v * (1 - k * 0.55)})`; g.fill(shift(q.path, q.lift[0] * k, q.lift[1] * k)) }
    g.globalCompositeOperation = "source-over"
  }
}
export const PAD = 10
/** Tek parça: kalın kâğıt dilimi; kenarı alttaki ışığı alır */
export function paintPiece(c, q, theme, L, dpr) {
  const t = SKIN[theme] ?? SKIN.light, [a, b, x1, y1] = q.box, w = x1 - a + PAD * 2, h = y1 - b + PAD * 2, g = c.getContext("2d"), n = Math.ceil(q.thick), heat = 0.25 + q.glow * 0.6, core = L.hi.split(",").map(Number)
  c.width = Math.ceil(w * dpr); c.height = Math.ceil(h * dpr); c.style.width = `${w}px`; c.style.height = `${h}px`
  g.setTransform(dpr, 0, 0, dpr, (PAD - a) * dpr, (PAD - b) * dpr); g.lineJoin = "round"
  for (let i = n; i > 0; i--) { const k = i / n, e = t.edge[0].map((v, j) => { const s = v + (t.edge[1][j] - v) * k; return Math.round(s + (core[j] - s) * heat * k ** 1.5) }); g.fillStyle = `rgb(${e})`; g.fill(shift(q.path, i * SLANT, i)) }
  const f = g.createLinearGradient(a, b, x1, y1); f.addColorStop(0, t.a); f.addColorStop(1, t.b); g.fillStyle = f; g.fill(q.path)
  g.save(); g.clip(q.path); g.strokeStyle = t.shine; g.lineWidth = 2.4; g.translate(0.8, 1); g.stroke(q.path); g.restore(); g.strokeStyle = t.rim; g.lineWidth = 0.7; g.stroke(q.path)
}
