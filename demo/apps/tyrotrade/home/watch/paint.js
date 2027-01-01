// Sahnenin boyası: mürekkep çizgi (geçmiş), ışık demeti (gelecek), süre fitili ve yanan para. Hepsi aynı `s`yi alır:
// { g, w, h, x, now, T (bakılan an), dark, c, heat (alevin açılışı 0…1) }
import { DAY, fmtDay, fmtMonth, HOUR } from "../state/time.js"
import { AT, burnedAt, draw, nodesOf, trace, yAt } from "./geo.js"
import { alpha, mix, smooth, stops } from "./ink.js"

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
  // Geçmiş: kâğıttaki mürekkep
  if (v[AT.load] < now) {
    const pts = trace(nodes, x, 9, -Infinity, Math.min(now, fire + HOUR)), old = ship.stage === "done"
    g.globalAlpha = k * (old ? 0.5 : strong ? 1 : calm ? 0.72 : 1)
    g.shadowColor = dark ? "rgba(0,0,0,.9)" : "rgba(20,34,60,.3)"; g.shadowBlur = 8; g.shadowOffsetX = 3; g.shadowOffsetY = 8
    g.strokeStyle = c.ink; g.lineWidth = strong ? 2.8 : calm ? 1.6 : 2.2; draw(g, pts); g.stroke()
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
  g.fillStyle = stops(g.createLinearGradient(x0, 0, x1, 0), [[0, alpha(c.heat[0], 0)], [0.5, alpha(c.heat[0], 0.34)], [1, alpha(c.heat[1], 0.5)]])
  g.filter = `blur(${R * 0.45}px)`; g.beginPath(); g.roundRect(x0, y - R * 0.5, x1 - x0 + 4, R, R / 2); g.fill(); g.restore()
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

/** Yanan para: kalınlığı o ana dek birikmiş dolar. Bakılan ana kadarı kor, ilerisi karar verilmezse yanacak olan; ucundaki dil gecikme payı kadar uzar. */
export function flame(s, v, ship, a = 1, strong) {
  const { g, x, now, T, dark, c, heat } = s, due = v[AT.due], done = v[AT.done], cold = ship.stage === "done", k = a * v[AT.show]
  if (!due || done - due < HOUR || v[AT.total] < 100 || k < 0.01) return null
  const th = v[AT.th] * heat, x0 = x(due), xd = x(done), R = 0.8 + (v[AT.total] * th) / 2, tail = cold ? 2 : Math.max(R * 1.5, x(done + v[AT.hi + 10]) - xd), x1 = xd + tail
  const bend = Math.max(DAY * 0.9, x.invert(13) - x.invert(0)), mid = (v[AT.in0] + v[AT.in1]) / 2, cy = (t) => v[AT.yA] + (v[AT.yB] - v[AT.yA]) * smooth((t - mid + bend) / (2 * bend))
  const P = [], up = [], dn = [], n = Math.max(8, Math.round((x1 - x0) / 3))
  for (let i = 0; i <= n; i++) { const px = x0 + ((x1 - x0) * i) / n, t = x.invert(px), u = (px - xd) / tail; P.push([px, cy(t), px <= xd ? 0.8 + (burnedAt(v, t, now) * th) / 2 : R * (1 - u ** 1.7)]) }
  P.forEach(([px, py, r], i) => { const [ax, ay] = P[Math.max(0, i - 1)], [bx, by] = P[Math.min(n, i + 1)], d = Math.hypot(bx - ax, by - ay) || 1, nx = (by - ay) / d, ny = -(bx - ax) / d; up.push([px + nx * r, py + ny * r]); dn.push([px - nx * r, py - ny * r]) })
  const body = new Path2D(); up.forEach((p, i) => (i ? body.lineTo(...p) : body.moveTo(...p))); for (let i = n; i >= 0; i--) body.lineTo(...dn[i]); body.closePath()
  const inner = (f) => up.map(([px, q], i) => [mix(px, dn[i][0], f), mix(q, dn[i][1], f)])
  const ramp = (f, tip = f) => stops(g.createLinearGradient(x0, 0, x1, 0), cold ? [[0, alpha(c.ink4, f)], [1, alpha(c.ink4, f)]] : [[0, alpha(c.heat[0], f)], [0.34, alpha(c.heat[1], f)], [(xd - x0) / (x1 - x0), alpha(c.heat[2], f)], [1, alpha(c.heat[2], tip)]])
  const cut = Math.min(x1, Math.max(x0, x(T)))
  g.save(); g.lineJoin = "round"; g.globalAlpha = k
  if (!cold) { g.save(); g.shadowColor = alpha(c.heat[2], dark ? 0.9 : 0.46); g.shadowBlur = (dark ? 34 : 26) * (strong ? 1.5 : 1); g.shadowOffsetY = dark ? 0 : 9; g.fillStyle = ramp(0.3, 0.1); g.fill(body); g.restore() }
  // ilerisi: içinden ışık geçen camsı akış
  g.save(); g.clip(body); g.fillStyle = ramp(dark ? 0.34 : 0.3, 0.08); g.fillRect(x0 - 4, 0, x1 - x0 + 8, s.h)
  g.lineWidth = 0.9; g.strokeStyle = ramp(0.5, 0); for (let f = 0.14; f < 0.9; f += 0.12) { draw(g, inner(f)); g.stroke() }
  g.lineWidth = Math.max(2, R * 0.5); g.strokeStyle = ramp(0.4, 0); draw(g, dn); g.stroke()
  if (cut > x0 + 0.5) { g.fillStyle = ramp(cold ? 0.5 : 1); g.fillRect(x0 - 4, 0, cut - x0 + 4, s.h); if (!cold) { g.lineWidth = Math.max(1.5, R * 0.4); g.strokeStyle = alpha(c.heat[2], 0.4); g.beginPath(); dn.filter((p) => p[0] <= cut).forEach((p, i) => (i ? g.lineTo(...p) : g.moveTo(...p))); g.stroke() } }
  g.restore()
  g.lineWidth = 1.3; g.strokeStyle = ramp(0.95, 0.35); g.stroke(body)
  if (R > 3 && !cold) { g.lineWidth = 1.2; g.strokeStyle = stops(g.createLinearGradient(x0, 0, x1, 0), [[0, "rgba(255,255,255,0)"], [0.3, `rgba(255,255,255,${dark ? 0.55 : 0.8})`], [0.9, `rgba(255,255,255,${dark ? 0.3 : 0.6})`], [1, "rgba(255,255,255,0)"]]); draw(g, inner(0.13)); g.stroke() }
  g.restore()
  return { x: xd, y: cy(done), r: R, tip: x1 }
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
  g.save(); g.font = `460 11px ${c.font}`; g.textAlign = "center"; g.lineWidth = 1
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
export function names({ g, w, c }, layout, a, phone) {
  g.save(); g.globalAlpha = a; g.textBaseline = "middle"; g.lineJoin = "round"
  const say = (t, px, y, font, tone) => { g.font = font; g.strokeStyle = alpha(c.paper, 0.85); g.lineWidth = 4; g.strokeText(t, px, y); g.fillStyle = tone; g.fillText(t, px, y) }
  for (const b of layout.bands) say(b.label, 30, (b.a + b.b) / 2, `460 11px ${c.font}`, c.ink3)
  for (const r of layout.rows ?? []) {
    g.strokeStyle = stops(g.createLinearGradient(0, 0, w, 0), [[0, c.line2], [0.8, c.line2], [1, "transparent"]]); g.lineWidth = 1
    g.beginPath(); g.moveTo(phone ? 0 : 30, r.bottom + 0.5); g.lineTo(w, r.bottom + 0.5); g.stroke()
    if (!phone && r.label) say(r.label, 30, (r.top + r.bottom) / 2, `540 12.5px ${c.font}`, c.ink)
  }
  g.restore()
}
