// Sahnenin boyası: mürekkep çizgi (geçmiş), ışık demeti (gelecek), süre fitili, cetvel. Yanan para flame.js'te. Hepsi aynı `s`yi alır:
// { g, w, h, x, now, T (bakılan an), dark, c, heat (alevin açılışı 0…1) }
import { DAY, fmtDay, fmtMonth, HOUR } from "../state/time.js"
import { AT, draw, nodesOf, trace, yAt } from "./geo.js"
import { alpha, stops } from "./ink.js"

const THREADS = 34
/** Geminin yolu. look: { a saydamlık, strong üstünde duruluyor, calm işi yok } */
export function wake({ g, x, now, dark, c }, v, ship, { a = 1, strong, calm }) {
  const k = a * v[AT.show]
  if (k < 0.01) return
  const nodes = nodesOf(v), end = v[AT.end], start = Math.max(now, v[AT.load]), open = ship.stage === "open", fire = ship.stage !== "done" && v[AT.total] > 100 && v[AT.due] < v[AT.done] ? v[AT.due] : Infinity
  g.save(); g.lineJoin = "round"; g.lineCap = "round"
  heatOf({ g, x, now, dark, c }, v, k)
  // Gelecek: kürenin ışığından çıkan olası varışlar
  if (end > now && fire > now) {
    const head = now >= v[AT.load] ? [[now, yAt(nodes, now)]] : []
    g.strokeStyle = alpha(strong ? c.core : c.light, (dark ? 0.2 : 0.17) * k * (strong ? 1.6 : 1)); g.lineWidth = strong ? 1 : 0.8
    if (dark) g.globalCompositeOperation = "lighter"
    if (v[AT.hi + 7] || v[AT.hi + 8]) for (let j = 0; j < THREADS; j++) {
      const u = (2 * (j + 0.5)) / THREADS - 1, q = u * (0.42 + 0.68 * u * u), n = nodesOf(v, q)
      draw(g, trace([...head, ...n.filter((p) => p[0] > now)], x, 9, -Infinity, fire)); g.stroke()
    }
    g.globalCompositeOperation = "source-over"
    const pts = trace(nodes, x, 9, start, fire)
    g.globalAlpha = k
    if (!open) { g.strokeStyle = alpha(c.hi, dark ? 0.24 : 0.55); g.lineWidth = strong ? 8 : 4.5; draw(g, pts); g.stroke() }
    if (open) g.setLineDash([1, 5])
    g.strokeStyle = open ? c.core : c.light; g.lineWidth = strong ? 2.6 : open ? 2 : 1.6; draw(g, pts); g.stroke(); g.setLineDash([])
  }
  // Geçmiş: kâğıttaki mürekkep, yaşlandıkça solar. Gecede ay ışığında dümen suyu.
  if (v[AT.load] < now) {
    const pts = trace(nodes, x, 9, -Infinity, Math.min(now, fire + HOUR)), old = ship.stage === "done"
    g.globalAlpha = k * (strong ? 1 : old ? 0.5 : calm ? 0.72 : 1)
    g.shadowColor = dark ? "rgba(0,0,0,.9)" : "rgba(20,34,60,.3)"; g.shadowBlur = 8; g.shadowOffsetX = 3; g.shadowOffsetY = 8
    g.strokeStyle = strong ? c.wake : stops(g.createLinearGradient(0, 0, x(now), 0), [[0, alpha(c.wake, 0.2)], [0.55, alpha(c.wake, 0.5)], [1, c.wake]]); g.lineWidth = strong ? 2.8 : calm ? 1.4 : 2.1; draw(g, pts); g.stroke()
    g.shadowColor = "transparent"
  }
  if (fire === Infinity) quay({ g, x, now, c }, v, k, ship)
  g.restore()
}
/** Bekleyişin ısısı: düz parça uzadıkça altı ısınır */
function heatOf({ g, x, now, dark, c }, v, k) {
  const a = v[AT.notice], b = v[AT.in0], days = (b - a) / DAY
  if (days < 1 || b < now - 2 * DAY) return
  const y = v[AT.yA], x0 = x(a), x1 = x(b), R = Math.min(20, 7 + days)
  g.save(); g.globalAlpha = k * Math.min(0.75, 0.16 + days / 26)
  if (dark) g.globalCompositeOperation = "lighter"
  const along = stops(g.createLinearGradient(x0, 0, x1, 0), [[0, alpha(c.heat[0], 0)], [0.5, alpha(c.heat[0], 0.1)], [1, alpha(c.heat[1], 0.15)]])
  g.fillStyle = along; for (let i = 1; i <= 5; i++) { const h = (R * 1.5 * i) / 5; g.beginPath(); g.roundRect(x0, y - h / 2, x1 - x0 + h / 3, h, h / 2); g.fill() } // Safari tuval bulanıklığı bilmez: üst üste ince katlar
  g.restore()
}
/** Rıhtımda: çizgi kalınlaşır, gemi bağlıdır */
function quay({ g, x, now, c }, v, k, ship) {
  const a = v[AT.in1], b = v[AT.done], y = v[AT.yB]
  const bar = (p, q, tone, al) => { if (q - p < HOUR) return; g.globalAlpha = k * al; g.strokeStyle = tone; g.lineWidth = 4.5; g.beginPath(); g.moveTo(x(p) + 3, y); g.lineTo(Math.max(x(p) + 3.1, x(q) - 2), y); g.stroke() }
  bar(a, Math.min(b, now), c.ink, ship.stage === "done" ? 0.45 : 0.9); bar(Math.max(a, now), b, c.light, ship.stage === "open" ? 0.28 : 0.5)
}

/** Fitil: izinli süre. Yanmış kısmı dolu, kalanı boş boncuk; bitince alev başlar. */
export function fuse({ g, x, T, now, c }, v, ship, a) {
  const from = v[AT.notice], due = v[AT.due], to = Math.min(due, v[AT.done])
  if (!due || !v[AT.total] || ship.stage === "done" || to < from) return
  g.save(); g.globalAlpha = a * v[AT.show]
  const n = nodesOf(v), step = Math.max(5.2, x(from + 12 * HOUR) - x(from)), hot = due > now ? c.heat[0] : c.heat[1]
  for (let px = x(from) + step / 2; px < x(to) - 1; px += step) {
    const t = x.invert(px), y = yAt(n, t)
    g.beginPath(); g.arc(px, y, 2.1, 0, 7)
    g.fillStyle = t <= T ? hot : c.paper; g.fill(); g.lineWidth = 1.1; g.strokeStyle = t <= T ? alpha(c.heat[1], 0.7) : c.heat[1]; g.stroke()
  }
  g.restore()
}

/** Laycan penceresi: yükleme şeridinin altında kıskaç; gemi geç geliyorsa kızarır */
export function laycan({ g, x, now, c }, v, ship, a) {
  const l = ship.laycan
  if (!l || !["open", "booked"].includes(ship.stage) || l.to < now) return
  const late = ship.loadEta > l.to, y = v[AT.yL] + 6.5, x0 = x(l.from), x1 = x(l.to)
  g.save(); g.globalAlpha = a * v[AT.show]; g.lineCap = "round"; g.strokeStyle = late ? c.bad : c.core; g.lineWidth = 1.5
  g.beginPath(); g.moveTo(x0, y - 3.5); g.lineTo(x0, y); g.lineTo(x1, y); g.lineTo(x1, y - 3.5); g.stroke()
  if (late) { g.setLineDash([1.5, 3]); g.beginPath(); g.moveTo(x1 + 3, y); g.lineTo(x(ship.loadEta), y); g.stroke() }
  g.restore()
}

/** Zaman cetveli: aylar ve haftalar; 6 haftada günler */
export function axis({ g, w, x, c }, y, weeks, phone, skip = -99) {
  g.save(); g.font = `460 12px ${c.font}`; g.textAlign = "center"; g.lineWidth = 1
  const from = x.invert(0), to = x.invert(w)
  for (let t = Math.ceil(from / DAY) * DAY; t < to; t += DAY) {
    const d = new Date(t), px = Math.round(x(t)) + 0.5, month = d.getUTCDate() === 1, week = d.getUTCDay() === 1
    if ((!month && !week) || Math.abs(px - skip) < 24) continue
    g.strokeStyle = month ? c.ink3 : c.line2; g.beginPath(); g.moveTo(px, y); g.lineTo(px, y + (month ? 7 : 4)); g.stroke()
    const label = weeks === 6 ? (week ? fmtDay(t) : "") : month ? fmtMonth(t) : ""
    if (!label || Math.abs(px - skip) < 40 || px < 24 || px > w - (phone ? 16 : 76)) continue
    g.fillStyle = c.ink3; g.fillText(label, px, y + 21)
  }
  g.restore()
}
/** Kıyı adları (gemiye göre) ya da limanlar (limana göre): sol kenarda */
export function names({ g, c }, layout, phone) {
  if (phone) return
  g.save(); g.textBaseline = "middle"; g.lineJoin = "round"
  const say = (t, px, y, font, tone) => { g.font = font; g.fillStyle = tone; g.fillText(t, px, y) }
  for (const b of layout.bands) say(b.label, 30, (b.a + b.b) / 2, `460 12px ${c.font}`, c.ink3)
  for (const r of layout.rows ?? []) say(r.label, 30, (r.lo + r.hi) / 2, `540 12.5px ${c.font}`, c.ink)
  g.restore()
}
