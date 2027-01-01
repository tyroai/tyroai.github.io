// Duvarın ışığı: mührü taşıyan kartın çevresi aydınlanır, geride kalanınki sönük kalır. Bulanık parçalar bir kez çizilir, karede yalnız taşınır.
import { clamp, curve } from "@tyro/ui"

export const alpha = (c, a) => { if (!c.startsWith("#")) return c; const n = parseInt(c.slice(1), 16); return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${a})` }
const make = (w, h) => { const c = document.createElement("canvas"); c.width = Math.max(1, Math.ceil(w)); c.height = Math.max(1, Math.ceil(h)); return [c, c.getContext("2d")] }
/** Tema ya da kart boyu değişince yenilenen parçalar */
export function sprites(el, cw, ch, dark) {
  const css = getComputedStyle(el), v = (n) => css.getPropertyValue(n).trim(), hi = v("--ty-light-hi"), light = v("--ty-light")
  const glow = (stops) => { const [c, g] = make(160, 160), r = g.createRadialGradient(80, 80, 0, 80, 80, 80); stops.forEach(([o, s]) => r.addColorStop(o, s)); g.fillStyle = r; g.fillRect(0, 0, 160, 160); return c }
  const [shade, s] = make(cw + 60, ch + 60)
  s.shadowColor = dark ? "rgba(0,0,0,.95)" : "rgba(38,18,14,.55)"; s.shadowBlur = 12; s.shadowOffsetX = 2000; s.fillStyle = "#000"; s.beginPath(); s.roundRect(30 - 2000, 30, cw, ch, 4); s.fill()
  return { hi, light, ink: v("--ty-ink"), ink3: v("--ty-ink-3"), ink4: v("--ty-ink-4"), line2: v("--ty-line-2"), dark, shade,
    warm: glow([[0, alpha(hi, dark ? 0.5 : 0.62)], [0.45, alpha(hi, dark ? 0.24 : 0.34)], [1, alpha(hi, 0)]]), clear: glow([[0, "rgba(0,0,0,1)"], [0.5, "rgba(0,0,0,.6)"], [1, "rgba(0,0,0,0)"]]) }
}
/**
 * s: { w, h, lay, lv: Map(kimlik → ışık), orb:{x,y}, carry 0..1, road:{x0,x1,y0,y1,pts,end}, scrub: sıra|null }
 */
export function paint(c, p, s) {
  const { w, h, lay } = s, dpr = Math.min(2, devicePixelRatio || 1), W = Math.round(w * dpr), H = Math.round(h * dpr)
  if (c.width !== W || c.height !== H) { c.width = W; c.height = H }
  const g = c.getContext("2d"), { cw, ch, rails, at } = lay, wall = rails[0] - 54, orb = s.orb
  g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, w, h)
  // Duvar: ışıksızken serin ve sönük
  const tone = g.createLinearGradient(0, wall, 0, wall + 130)
  tone.addColorStop(0, "rgba(0,0,0,0)"); tone.addColorStop(1, p.dark ? "rgba(0,0,0,.42)" : "rgba(34,34,58,.11)")
  g.fillStyle = tone; g.fillRect(0, wall, w, h - wall)
  const gw = cw * 3.3, gh = ch * 2.5
  const each = (f) => { for (const [id, q] of at) f(q, s.lv.get(id) ?? 0) }
  g.globalCompositeOperation = "destination-out"
  each((q, l) => { if (l < 0.03) return; g.globalAlpha = l * 0.62; g.drawImage(p.clear, q.x + cw / 2 - gw / 2, q.y + ch / 2 - gh / 2, gw, gh) })
  g.globalCompositeOperation = p.dark ? "lighter" : "source-over"
  each((q, l) => { if (l < 0.03) return; g.globalAlpha = l * (p.dark ? 0.4 : 0.4); g.drawImage(p.warm, q.x + cw / 2 - gw / 2, q.y + ch / 2 - gh / 2, gw, gh) })
  // Kürenin kendi ışığı: elde taşınırken duvara yaklaşır
  const R = 150 + s.carry * 130; g.globalAlpha = 0.75 + s.carry * 0.25; g.drawImage(p.warm, orb.x - R, orb.y - R, R * 2, R * 2)
  g.globalAlpha = 1; g.globalCompositeOperation = "source-over"
  // Raylar
  for (const y of rails) {
    g.save(); g.shadowColor = p.dark ? "rgba(0,0,0,.9)" : "rgba(20,14,24,.34)"; g.shadowBlur = 5; g.shadowOffsetX = 2 * dpr; g.shadowOffsetY = 6 * dpr
    const m = g.createLinearGradient(0, y - 2, 0, y + 2); m.addColorStop(0, p.dark ? "#8b8b99" : "#ffffff"); m.addColorStop(0.4, p.dark ? "#4b4b57" : "#c3c1ca"); m.addColorStop(1, p.dark ? "#1c1c22" : "#85828f")
    g.fillStyle = m; g.fillRect(-10, y - 1.75, w + 20, 3.5); g.restore()
  }
  // Gölgeler: ışık dururken sol üstten, küre eldeyken küreden
  each((q, l) => {
    const x = q.x + cw / 2, y = q.y + ch / 2, dx = x - orb.x, dy = y - orb.y, d = Math.hypot(dx, dy) || 1, far = clamp(d * 0.05, 5, 17), k = s.carry
    g.globalAlpha = (0.34 + 0.5 * l) * (p.dark ? 0.9 : 0.62) * (1 - k * clamp(d / 900, 0, 0.62)); g.drawImage(p.shade, q.x - 30 + 4 * (1 - k) + (dx / d) * far * k, q.y - 30 + 8 * (1 - k) + (dy / d) * far * k)
  })
  g.globalAlpha = 1
  road(g, p, s, dpr)
}
/** Yayılım: mühür basıldığı günden bugüne kaç kişiye ulaştı; ucunda küre */
function road(g, p, s, dpr) {
  const { x0, x1, y0, y1, pts, end } = s.road
  if (pts.length < 2 || end <= 0) return
  const n = pts.length - 1, X = (i) => x0 + (i / n) * (x1 - x0), Y = (v) => y0 - v * (y0 - y1), cut = Math.min(n, end * n), line = pts.map((v, i) => [X(i), Y(v)]), d = new Path2D(curve(line)), tip = X(cut)
  // Tavan: herkes
  g.save(); g.setLineDash([1.5, 6]); g.lineCap = "round"; g.strokeStyle = p.ink4; g.lineWidth = 1.5; g.beginPath(); g.moveTo(x0, y1); g.lineTo(x1, y1); g.stroke(); g.restore()
  g.save(); g.beginPath(); g.rect(0, 0, end < 1 ? tip : s.w, y0 + 90); g.clip()
  const body = new Path2D(`${curve(line)}L${s.w} ${Y(pts[n])}L${s.w} ${y0 + 60}L${x0} ${y0 + 60}Z`), wash = g.createLinearGradient(0, y1, 0, y0 + 60)
  wash.addColorStop(0, alpha(p.hi, p.dark ? 0.42 : 0.6)); wash.addColorStop(0.55, alpha(p.hi, p.dark ? 0.14 : 0.2)); wash.addColorStop(1, alpha(p.hi, 0))
  if (p.dark) g.globalCompositeOperation = "lighter"
  g.fillStyle = wash; g.fill(body); g.globalCompositeOperation = "source-over"
  g.shadowColor = alpha(p.light, 0.45); g.shadowBlur = 12; g.shadowOffsetY = 5 * dpr; g.strokeStyle = p.light; g.lineWidth = 2.4; g.lineCap = "round"; g.lineJoin = "round"; g.stroke(d); g.restore()
  if (s.scrub != null) {
    const x = X(s.scrub), y = Y(pts[s.scrub]), m = g.createLinearGradient(0, y1 - 8, 0, y0 + 40); m.addColorStop(0, alpha(p.light, 0)); m.addColorStop(0.4, alpha(p.light, 0.8)); m.addColorStop(1, alpha(p.light, 0))
    g.strokeStyle = m; g.lineWidth = 1; g.beginPath(); g.moveTo(x, y1 - 8); g.lineTo(x, y0 + 40); g.stroke()
    g.fillStyle = p.dark ? "#111116" : "#fff"; g.strokeStyle = p.light; g.lineWidth = 2; g.beginPath(); g.arc(x, y, 4.5, 0, 7); g.fill(); g.stroke()
  }
}
