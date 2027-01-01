// Yedek ressam: WebGL yoksa aynı sahneyi düz tuvalle çizer (kabartmasız ama aynı veri, aynı etkileşim).
import { SHAPES } from "@/state/index.js"
import { X, Y } from "./pins.js"

export class Flat {
  constructor(canvas) { this.canvas = canvas; this.g = canvas.getContext("2d") }
  build() {} setPins() {} setSparks() {}
  theme(c, dark) { this.c = c; this.dark = dark }
  resize(w, h, dpr) { this.canvas.width = Math.round(w * dpr); this.canvas.height = Math.round(h * dpr); this.w = w; this.h = h; this.dpr = dpr }
  draw({ cam, field, day, paths, sp, spark }) {
    const { g, c } = this, P = (x, y, z) => cam.project(x, y, z)
    g.setTransform(this.dpr, 0, 0, this.dpr, 0, 0); g.clearRect(0, 0, this.w, this.h); g.lineJoin = "round"; g.lineWidth = 1
    const trace = (z) => { g.beginPath(); for (const s of SHAPES) for (const [ring] of s.polys) ring.forEach(([a, b], i) => { const p = P(X(a), Y(b), z); g[i ? "lineTo" : "moveTo"](p.x, p.y) }) }
    trace(-0.3); g.fillStyle = this.dark ? "#050507" : "#c9c5d2"; g.fill()
    for (const s of SHAPES) {
      const deep = field.pit[s.plate]
      g.beginPath(); for (const [ring] of s.polys) ring.forEach(([a, b], i) => { const p = P(X(a), Y(b), 0); g[i ? "lineTo" : "moveTo"](p.x, p.y) }); g.closePath()
      g.globalAlpha = 1 - field.dim[s.plate] * 0.6; g.fillStyle = this.dark ? "#1d1d24" : "#f4f3f7"; g.fill(); g.fillStyle = `rgba(6,4,14,${deep * (this.dark ? 0.8 : 0.45)})`; g.fill(); g.strokeStyle = this.dark ? "#34343f" : "#dcd9e3"; g.stroke()
    }
    g.globalAlpha = 1; g.strokeStyle = c.light
    for (const p of paths) { const a = P(p[0], p[1], p[2]), b = P(p[3], p[4], p[5]); g.globalAlpha = Math.min(1, p[7] + p[9]); g.lineWidth = 0.6 + p[6] * 0.6; g.beginPath(); g.moveTo(a.x, a.y); g.quadraticCurveTo((a.x + b.x) / 2, Math.min(a.y, b.y) - 40, b.x, b.y); g.stroke() }
    g.fillStyle = c.light
    for (let i = 0; i < sp.n; i++) if (sp.start[i] <= day && sp.end[i] >= day) { const l = field.L[sp.lamp[i]], p = P(sp.x[i], sp.y[i], 0.02); g.globalAlpha = 0.6 * (1 - field.dim[l.plate]); g.fillRect(p.x - spark / 2, p.y - spark / 2, spark, spark) }
    for (const l of field.L) {
      if (l.h < 0.004) continue
      const a = P(l.cx, l.cy, l.base), b = P(l.cx, l.cy, l.base + l.tall), r = Math.max(2, l.rad * cam.scale)
      g.globalAlpha = 1 - l.off * 0.9; g.lineCap = "round"; g.lineWidth = r * 2; g.strokeStyle = l.g > 0.05 ? c.light : c.ash; g.beginPath(); g.moveTo(a.x, a.y); g.lineTo(b.x, b.y); g.stroke()
      if (l.lit > 0.05) { const h = g.createRadialGradient(b.x, b.y, 0, b.x, b.y, 44); h.addColorStop(0, c.hot); h.addColorStop(1, `${c.hot}00`); g.globalAlpha = Math.min(0.7, l.lit * 0.6); g.fillStyle = h; g.fillRect(b.x - 44, b.y - 44, 88, 88); g.fillStyle = c.light }
    }
    g.globalAlpha = 1
  }
}
