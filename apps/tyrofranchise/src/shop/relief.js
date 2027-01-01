// Ülke kabartması: kalın bir kâğıt levha. Bayisi olan il dolu, boş il delik; delik ne kadar derinse kaçan iş o kadar büyük.
import { BOUNDS, SHAPES } from "@/state/index.js"

const KX = Math.cos((39 * Math.PI) / 180)
/** Kutuya sığan izdüşüm: { x(lon), y(lat), lon(x), lat(y), k (px/derece), w, h } */
export function project(w, h, { pad = 10, top = 0 } = {}) {
  const [W, S, E, N] = BOUNDS, k = Math.min((w - pad * 2) / ((E - W) * KX), (h - top - pad * 2) / (N - S)), mw = (E - W) * KX * k, mh = (N - S) * k, ox = (w - mw) / 2, oy = top + (top ? Math.min((h - top - mh) * 0.9, 30 + (h - top - mh) * 0.42) : (h - mh) / 2)
  return { k, x: (lon) => ox + (lon - W) * KX * k, y: (lat) => oy + (N - lat) * k, lon: (x) => W + (x - ox) / (KX * k), lat: (y) => N - (y - oy) / k, w, h }
}
export function pathOf(shape, m) {
  const p = new Path2D()
  for (const [ring] of shape.polys) { ring.forEach(([x, y], i) => (i ? p.lineTo(m.x(x), m.y(y)) : p.moveTo(m.x(x), m.y(y)))); p.closePath() }
  return p
}
const TONES = {
  light: { a: "#ffffff", b: "#e6e4ec", edge: ["#c9c7d3", "#a9a6b6"], line: "rgba(30,26,48,.13)", shine: "rgba(255,255,255,.95)", pit: [226, 223, 233], deep: [92, 84, 116], wall: [[206, 202, 217], [142, 136, 160]], lift: 0.22, ribs: ["#f7f6fa", "rgba(60,52,84,.3)"], inner: "rgba(24,20,44,", cast: "rgba(24,20,44,.26)" },
  dark: { a: "#45434f", b: "#2e2c37", edge: ["#1f1d26", "#121017"], line: "rgba(0,0,0,.5)", shine: "rgba(255,255,255,.17)", pit: [27, 25, 33], deep: [5, 4, 8], wall: [[62, 59, 71], [18, 16, 23]], lift: 0.05, ribs: ["#4a4755", "rgba(0,0,0,.6)"], inner: "rgba(0,0,0,", cast: "rgba(0,0,0,.6)" },
}
/** Durağan katman. rows: provinces() · dealers: [{ lon, lat, live }] · light: [r,g,b] ışık renkleri { hi, core } */
export function paintLand(g, m, rows, dealers, theme, light, dpr) {
  const t = TONES[theme] ?? TONES.light, paths = new Map(SHAPES.map((s) => [s.plate, pathOf(s, m)])), all = new Path2D()
  for (const p of paths.values()) all.addPath(p)
  const thick = Math.max(4, m.k * 0.13)
  g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, m.w, m.h)
  g.save(); g.shadowColor = t.cast; g.shadowBlur = 34 * dpr; g.shadowOffsetX = 9 * dpr; g.shadowOffsetY = (thick + 18) * dpr; g.fillStyle = t.edge[1]; g.fill(all); g.restore()
  for (let i = Math.ceil(thick); i > 0; i--) { g.save(); g.translate(i * 0.42, i); g.fillStyle = i < 2 ? t.edge[0] : t.edge[1]; g.fill(all); g.restore() }
  const face = g.createLinearGradient(m.w * 0.1, 0, m.w * 0.75, m.h); face.addColorStop(0, t.a); face.addColorStop(1, t.b)
  g.fillStyle = face; g.fill(all); g.lineJoin = "round"
  // Boş iller levhada delik: kuzey ve batı duvarı görünür, dibi kaçan iş kadar derin ve karanlık
  const scale = Math.max(0.45, Math.min(1.3, m.k / 72)), at = (p, dx, dy) => { const q = new Path2D(); q.addPath(p, new DOMMatrix().translate(dx, dy)); return q }, mix3 = (a, b, v) => a.map((x, i) => Math.round(x + (b[i] - x) * v))
  for (const r of rows) {
    if (!r.empty) continue
    const p = paths.get(r.plate), v = Math.min(1, 0.08 + r.hollow * 0.95), D = Math.max(2, Math.round((3 + v * 13) * scale)), floor = mix3(t.pit, t.deep, v ** 0.9), [bx0, by0, bx1, by1] = SHAPES.find((s) => s.plate === r.plate).box
    g.save(); g.clip(p); for (let i = 0; i < D; i++) { g.fillStyle = `rgb(${mix3(t.wall[0], t.wall[1], i / D)})`; g.fill(at(p, i * 0.42, i)) }
    const low = at(p, D * 0.42, D), q = g.createLinearGradient(m.x(bx0), m.y(by1), m.x(bx1), m.y(by0)); q.addColorStop(0, `rgb(${floor.map((c) => Math.round(c * 0.84))})`); q.addColorStop(1, `rgb(${floor.map((c) => Math.round(c + (255 - c) * t.lift))})`); g.fillStyle = q; g.fill(low)
    g.clip(low); g.shadowColor = `${t.inner}${0.34 + v * 0.4})`; g.shadowBlur = D * 1.1 * dpr; g.shadowOffsetX = D * 0.5 * dpr; g.shadowOffsetY = D * 0.6 * dpr; g.strokeStyle = `${t.inner}.7)`; g.lineWidth = 1.5; g.stroke(low); g.restore()
  }
  // Delikler arasında kalan ince kaburgalar: yüzeyin kendisi, sağ altı ışıkta
  for (const r of rows) { if (!r.empty) continue; const p = paths.get(r.plate); g.save(); g.translate(0.5, 0.8); g.strokeStyle = t.ribs[1]; g.lineWidth = 2.4 * Math.min(1, scale); g.stroke(p); g.restore(); g.strokeStyle = t.ribs[0]; g.lineWidth = 1.9 * Math.min(1, scale); g.stroke(p) }
  // Düz iller arasındaki ince oluk
  g.strokeStyle = t.line; g.lineWidth = 0.8; for (const r of rows) if (!r.empty) g.stroke(paths.get(r.plate))
  g.save(); g.translate(0.8, 0.9); g.strokeStyle = t.shine; g.lineWidth = 0.6; for (const r of rows) if (!r.empty) g.stroke(paths.get(r.plate)); g.restore()
  // Bayiler: yüzeydeki küçük ışıklar
  for (const d of dealers) {
    const x = m.x(d.lon), y = m.y(d.lat), r = (1.6 + Math.sqrt(d.live) * 0.17) * Math.min(1.4, m.k / 72), R = r * 5.5, q = g.createRadialGradient(x, y, 0, x, y, R)
    q.addColorStop(0, `rgba(${light.hi},${theme === "dark" ? 0.75 : 0.6})`); q.addColorStop(0.35, `rgba(${light.hi},.24)`); q.addColorStop(1, `rgba(${light.hi},0)`)
    g.fillStyle = q; g.fillRect(x - R, y - R, 2 * R, 2 * R); g.fillStyle = theme === "dark" ? "#fff0f6" : `rgb(${light.core})`; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill()
  }
  return paths
}
/** Tutulan adayın uyduğu oyuklar içeriden aydınlanır: glow Map(plaka → 0-1) */
export function paintGlow(g, m, paths, glow, light, dpr, theme) {
  g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, m.w, m.h)
  for (const [plate, v] of glow) {
    if (v <= 0.02) continue
    const s = SHAPES.find((x) => x.plate === plate), [a, b, c, d] = s.box, cx = m.x((a + c) / 2), cy = m.y((b + d) / 2), r = Math.max(m.x(c) - m.x(a), m.y(b) - m.y(d)) * 0.62, q = g.createRadialGradient(cx, cy, 0, cx, cy, r)
    if (v > 0.6) { q.addColorStop(0, `rgba(${light.hot},.96)`); q.addColorStop(0.5, `rgba(${light.hi},.92)`); q.addColorStop(1, `rgba(${light.core},.6)`) } else { q.addColorStop(0, `rgba(${light.hi},${v * 1.1})`); q.addColorStop(1, `rgba(${light.core},${v * 0.5})`) }
    g.save(); g.clip(paths.get(plate)); g.fillStyle = q; g.fillRect(cx - r * 2, cy - r * 2, r * 4, r * 4); g.restore()
    if (v > 0.6) { g.save(); g.globalCompositeOperation = theme === "dark" ? "lighter" : "multiply"; const h = g.createRadialGradient(cx, cy, 0, cx, cy, r * 2.2); h.addColorStop(0, `rgba(${light.hi},${0.4 * v})`); h.addColorStop(1, `rgba(${light.hi},0)`); g.fillStyle = h; g.fillRect(cx - r * 2.2, cy - r * 2.2, r * 4.4, r * 4.4); g.restore() }
  }
}
export const rgb = (hex) => { const n = parseInt(hex.trim().slice(1), 16); return `${n >> 16},${(n >> 8) & 255},${n & 255}` }
