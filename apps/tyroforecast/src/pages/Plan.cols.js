// Plan sütunlarının malzemesi: açık ay ışıkla dolu (ucu belirsizliği kadar dağınık), kilitli ay kurumuş mürekkep. Hedef gergin bir tel.
import { clamp, rng, sum } from "@tyro/ui"
import { MONTHS, N, SPLIT } from "../ufuk/calendar.js"
import { alpha, light2d, smooth } from "../ufuk/paint.js"

/** Ayın telleri: olası yolların o aya düşen toplamı, ortasına oranlı ve karışık sırada. Uç ne kadar saçaklıysa ay o kadar belirsiz */
export const hazeOf = (w, unit) => w.once(`pl-tel${unit}`, () => { const r = w.run({}, unit), at = new Map(MONTHS.map((m) => [m.key, []])); r.weeks.forEach((_, i) => SPLIT[N + i].forEach(([k, f]) => at.get(k)?.push([i, f])))
  return MONTHS.map((m, q) => { const ws = at.get(m.key), a = Array.from(r.paths, (p) => sum(ws, ([i, f]) => p[i] * f)).sort((p, n) => p - n), mid = (a[79] + a[80]) / 2 || 1; return rng(`tel-${q}`).shuffle(Array.from(a, (v) => v / mid)) }) })

const grad = (g, x0, y0, x1, y1, list) => { const q = g.createLinearGradient(x0, y0, x1, y1); for (const [t, c] of list) q.addColorStop(clamp(t, 0, 1), c); return q }
const pipe = (x, y, w, h, r) => { const p = new Path2D(); p.roundRect(x, y, w, Math.max(0, h), [r, r, 0, 0]); return p }

/**
 * s: { g, w, h, x(i) sütunun solu, step, y, base, top, dark, c, reveal } · rows: w.ledger · haze · dry: ay başına 0 (ışık) … 1 (mürekkep)
 * family: vurgulanan aile sırası (ya da -1) · on: seçili ay · hover · was, grown: açığı kapatılan ayın önceki hâli ve sırası (büyüyen uçlar yanar)
 */
export function paintCols(s, rows, haze, { dry, family, on, hover, was, grown }) {
  const { g, w, h, x, step, y, base, dark, c, reveal } = s, tw = Math.min(step * 0.64, 84), pad = (step - tw) / 2, grow = (i) => smooth(clamp(reveal * 1.9 - i * 0.075, 0, 1))
  // Açık ayların masaya vuran ışığı
  g.save(); g.globalAlpha = reveal
  g.drawImage(light2d(w, h, (q) => rows.forEach((m, i) => { const k = 1 - dry[i]; if (k < 0.02) return; const cx = x(i) + step / 2, yy = y(m.value), r = step * 1.25, p = q.createRadialGradient(cx, yy, 2, cx, yy, r); p.addColorStop(0, alpha(c.hi, (dark ? 0.34 : 0.42) * k)); p.addColorStop(1, alpha(c.hi, 0)); q.fillStyle = p; q.fillRect(cx - r, yy - r, r * 2, r * 2) })), 0, 0, w, h); g.restore()
  g.strokeStyle = c.line2; g.lineWidth = 1; g.beginPath(); g.moveTo(x(0) - 6, base + 0.5); g.lineTo(x(12) + 6, base + 0.5); g.stroke()
  rows.forEach((m, i) => {
    const X = x(i) + pad, k = grow(i), H = (base - y(m.value)) * k, T = base - H, d = dry[i], body = pipe(X, T, tw, H, 2), focus = on === i || hover === i, seam = (v) => base - (base - y(v)) * k
    // Hedefe kalan boşluk: kalıbın boş kısmı
    if (m.aim) { const ty = seam(m.aim); if (ty < T - 1) { g.fillStyle = alpha(c.ink, dark ? 0.09 : 0.055); g.fill(pipe(X, ty, tw, T - ty, 2)) } }
    if (d < 1) {
      g.save(); g.globalAlpha = 1 - d
      // Kalıbın içi ışık telleri: ortası sık ve parlak bir demet; uçta her tel kendi olasılığında biter
      const n = Math.max(7, Math.round(tw / 1.9)), v = haze[i], end = (j) => seam(m.value * v[j % 160])
      g.fillStyle = grad(g, 0, T - 2, 0, base, dark ? [[0, alpha(c.light, 0.05)], [0.3, alpha(c.light, 0.3)], [1, alpha(c.light, 0.05)]] : [[0, alpha(c.hi, 0.12)], [0.25, alpha(c.hi, 0.8)], [1, alpha(c.hi, 0.16)]]); g.fillRect(X, T, tw, H)
      if (dark) g.globalCompositeOperation = "lighter"
      g.lineCap = "round"
      for (let j = 0; j < n; j++) {
        const u = ((j + 0.5) / n) * 2 - 1, px = X + ((j + 0.5) * tw) / n, top = end(j), lit = (0.62 + 0.38 * Math.sqrt(1 - u * u)) * (focus ? 1.15 : 1), deep = Math.min(1, lit)
        g.strokeStyle = grad(g, 0, top, 0, base, dark ? [[0, alpha(c.hi, 0.1)], [0.07, alpha(c.hi, deep)], [0.4, alpha(c.light, 0.6 * deep)], [1, alpha(c.light, 0.1)]] : [[0, alpha(c.light, 0.12)], [0.08, alpha(c.light, 0.9 * deep)], [0.4, alpha(c.light, 0.55 * deep)], [1, alpha(c.light, 0.14)]]); g.lineWidth = 1.05
        g.beginPath(); g.moveTo(px, base); g.lineTo(px, top); g.stroke();
      }
      g.globalCompositeOperation = "source-over"; g.shadowColor = c.hi; g.shadowBlur = focus ? 16 : 8; g.strokeStyle = dark ? "#fff3d6" : c.core; g.lineWidth = focus ? 2.2 : 1.5; g.lineCap = "round"; g.beginPath(); g.moveTo(X + 1, T); g.lineTo(X + tw - 1, T); g.stroke(); g.restore()
    }
    if (d > 0) {
      // Mürekkep dipten yukarı kurur
      const dryTop = base - H * Math.min(1, d * 1.02); g.save(); g.beginPath(); g.rect(X - 20, dryTop, tw + 40, base - dryTop + 2); g.clip()
      g.shadowColor = dark ? "rgba(0,0,0,.8)" : "rgba(15,15,28,.32)"; g.shadowBlur = 10; g.shadowOffsetX = 3; g.shadowOffsetY = 4; g.fillStyle = dark ? grad(g, 0, T, 0, base, [[0, "#f3f3f7"], [1, "#a9aab8"]]) : grad(g, 0, T, 0, base, [[0, "#0f0f16"], [1, "#34343f"]]); g.fill(body); g.shadowColor = "transparent"
      g.fillStyle = grad(g, X, 0, X + tw, 0, [[0, "rgba(255,255,255,.34)"], [0.16, "rgba(255,255,255,0)"], [0.84, "rgba(0,0,0,0)"], [1, "rgba(0,0,0,.3)"]]); g.fill(body); g.restore()
    }
    // Aileler: katmanlar arasında ince derz; üstüne gelinen aile parlar
    let acc = 0
    m.cells.forEach((q, f) => { const a = seam(acc), b = seam(acc + q.value); acc += q.value
      if (family === f) { const veil = (y0, y1) => { g.fillStyle = alpha(c.paper, d > 0.5 ? 0.5 : 0.66); g.fillRect(X - 1, y0, tw + 2, Math.max(0, y1 - y0)) }; veil(T - 2, b); veil(a, base); g.save(); g.shadowColor = c.hi; g.shadowBlur = 14; g.strokeStyle = d > 0.5 ? c.light : dark ? "#fff0cf" : c.core; g.lineWidth = 1.6; g.beginPath(); g.moveTo(X, b); g.lineTo(X + tw, b); g.moveTo(X, a); g.lineTo(X + tw, a); g.stroke(); g.restore() }
      if (focus && family < 0 && f < 8 && a - b > 2.5) { g.strokeStyle = d > 0.5 ? (dark ? "rgba(0,0,0,.28)" : "rgba(255,255,255,.24)") : dark ? "rgba(20,10,0,.6)" : "rgba(255,255,255,.85)"; g.lineWidth = 1; g.beginPath(); g.moveTo(X + 1, Math.round(b) + 0.5); g.lineTo(X + tw - 1, Math.round(b) + 0.5); g.stroke() } })
    // Açığı kapatan uçlar: her aile diliminin büyüyen ucu akkor
    if (was && grown === i) {
      let up = 0; g.save(); g.shadowColor = c.hi; g.shadowBlur = 14
      m.cells.forEach((q, f) => { up += q.value; const more = q.value - was.cells[f].value; if (more <= 0) return; const a = seam(up), t = Math.max(2.5, seam(up - more) - a); g.fillStyle = grad(g, X, 0, X + tw, 0, [[0, c.light], [0.5, dark ? "#fff3d6" : "#fff7e6"], [1, c.light]]); for (let n = 0; n < 2; n++) g.fillRect(X - 3, a - t / 2, tw + 6, t) })
      g.restore()
    }
  })
  if (!rows[0].target) return
  // Hedef teli: her ayda düz durur, aralarda gerilir
  const way = new Path2D(); rows.forEach((m, i) => { const ty = y(m.aim), a = x(i) + pad - 5, b = x(i) + pad + tw + 5; if (i) way.lineTo(a, ty); else way.moveTo(a, ty); way.lineTo(b, ty) })
  g.save(); g.beginPath(); g.rect(0, 0, x(0) + (x(12) - x(0)) * smooth(clamp(reveal * 1.6 - 0.5, 0, 1)), h); g.clip(); g.lineJoin = "round"; g.strokeStyle = alpha(c.paper, 0.85); g.lineWidth = 4; g.stroke(way)
  g.shadowColor = dark ? "rgba(0,0,0,.9)" : "rgba(15,15,28,.35)"; g.shadowBlur = 4; g.shadowOffsetX = 2; g.shadowOffsetY = 5; g.strokeStyle = c.ink; g.lineWidth = 1.5; g.stroke(way); g.restore()
}
