// Yanan para: her tel 10 bin dolar. Teller süre dolunca tek noktadan çıkar, para arttıkça açılır; son tondan sonra gecikme payı kadar saçaklanır.
import { DAY, HOUR } from "../state/time.js"
import { AT, burnedAt } from "./geo.js"
import { alpha, smooth, stops } from "./ink.js"

const COIN = 10000, BANDS = 5
const dice = (i) => { const q = Math.sin(i * 127.1 + 11.7) * 43758.5453; return q - Math.floor(q) }

/** Alevin yeri ve ucu; çizmeden. Adlar ve rakamlar buna göre yerleşir. */
export function flameBox({ x, heat }, v, ship) {
  const due = v[AT.due], done = v[AT.done], cold = ship.stage === "done"
  if (!due || done - due < HOUR || v[AT.total] < 100) return null
  const th = v[AT.th] * heat, x0 = x(due), xd = x(done), r = 0.8 + (v[AT.total] * th) / 2
  return { x0, x: xd, y: v[AT.yB], r, th, cold, tip: xd + (cold ? 2 : Math.max(12, r * 1.9, x(done + v[AT.hi + 10]) - xd)) }
}

/** Bakılan ana kadarı yanmış kor, ilerisi karar verilmezse yanacak olan */
export function flame(s, v, ship, e, a = 1, strong) {
  const k = a * v[AT.show]
  if (!e || k < 0.01) return
  const { g, x, now, T, dark, c } = s, { x0, x: xd, r: R, th, cold, tip } = e, tail = tip - xd
  const bend = Math.max(DAY * 0.9, x.invert(13) - x.invert(0)), mid = (v[AT.in0] + v[AT.in1]) / 2, cy = (t) => v[AT.yA] + (v[AT.yB] - v[AT.yA]) * smooth((t - mid + bend) / (2 * bend))
  // Omurga: eşit adımlı [x, y, yarı kalınlık, dik yön]
  const n = Math.max(6, Math.round((xd - x0) / 5)), S = []
  for (let i = 0; i <= n; i++) { const px = x0 + ((xd - x0) * i) / n, t = x.invert(px); S.push([px, cy(t), Math.min(R, 0.8 + (burnedAt(v, t, now) * th) / 2)]) }
  S.forEach((p, i) => { const [ax, ay] = S[Math.max(0, i - 1)], [bx, by] = S[Math.min(n, i + 1)], d = Math.hypot(bx - ax, by - ay) || 1; p.push((ay - by) / d, (bx - ax) / d) })
  // sway: teller ipek gibi hafifçe birbirinin üstünden geçer
  const edge = (u, sway = 0, j = 0) => S.map(([px, py, r, nx, ny], i) => { const q = r * (u + sway * Math.sin(j * 2.4 + i * 0.31)); return [px + nx * q, py + ny * q] })
  const body = new Path2D(); edge(-1).forEach((p, i) => (i ? body.lineTo(...p) : body.moveTo(...p))); edge(1).reverse().forEach((p) => body.lineTo(...p)); body.closePath()
  const hot = (f, lift = 0, out = f) => stops(g.createLinearGradient(x0, 0, tip, 0), cold ? [[0, alpha(c.ink4, f * 0.6)], [1, alpha(c.ink4, f * 0.6)]]
    : [[0, alpha(c.heat[0], f)], [0.3 + lift, alpha(c.heat[1], f)], [Math.max(0.5 + lift, ((xd - x0) / (tip - x0)) * 0.94), alpha(c.heat[2], f)], [1, alpha(c.heat[2], out)]])
  const cut = Math.min(xd, Math.max(x0, x(T))), half = (from, to, fn) => { if (to <= from) return; g.save(); g.beginPath(); g.rect(from, 0, to - from, s.h); g.clip(); fn(); g.restore() }

  g.save(); g.lineJoin = "round"; g.lineCap = "round"; g.globalAlpha = k
  if (!cold) { g.save(); g.shadowColor = alpha(c.heat[1], dark ? 0.95 : 0.5); g.shadowBlur = (dark ? 30 : 22) * (strong ? 1.5 : 1); g.shadowOffsetY = dark ? 0 : 8; g.fillStyle = hot(dark ? 0.24 : 0.3, 0, 0.1); g.fill(body); g.restore() }
  // Teller beş bantta çizilir: üsttekiler ışık alır, alttakiler gölgede kalır
  const count = Math.min(90, Math.max(5, Math.round(v[AT.total] / COIN))), bands = Array.from({ length: BANDS }, () => new Path2D())
  for (let j = 0; j < count; j++) {
    const u = count > 1 ? (2 * j) / (count - 1) - 1 : 0, p = bands[Math.min(BANDS - 1, Math.floor(((u + 1) / 2) * BANDS))]
    edge(u * 0.95, 0.05, j).forEach((q, i) => (i ? p.lineTo(...q) : p.moveTo(...q)))
    if (cold) continue
    // Saçak: ortadakiler uzağa gider, dışarıdakiler erken söner ve hafifçe açılır
    const len = tail * (0.25 + 0.75 * dice(j + count) ** 0.8) * (1 - 0.5 * u * u), y = S[n][1] + (u * 0.95 + 0.05 * Math.sin(j * 2.4 + n * 0.31)) * S[n][2]
    p.quadraticCurveTo(xd + len * 0.5, y, xd + len, y - u * R * 0.12)
  }
  half(cut, tip + 4, () => { // gelecek: içinden deniz görünen ipek
    g.fillStyle = stops(g.createLinearGradient(cut, 0, xd, 0), [[0, alpha(c.heat[1], dark ? 0.34 : 0.3)], [0.7, alpha(c.heat[2], dark ? 0.16 : 0.14)], [1, alpha(c.heat[2], 0)]]); g.fill(body)
    bands.forEach((p, i) => { g.lineWidth = dark ? 0.9 : 1; g.strokeStyle = hot(dark ? 0.95 - i * 0.08 : 0.66 + i * 0.08, 0.16 - i * 0.07, 0); g.stroke(p) })
  })
  half(x0 - 4, cut, () => { // yanmış: dolu kor
    g.fillStyle = hot(cold ? 0.55 : 1); g.fill(body)
    if (cold) return
    bands.forEach((p, i) => { g.lineWidth = 0.9; g.strokeStyle = i < 2 ? `rgba(255,246,214,${0.5 - i * 0.2})` : i === 2 ? alpha(c.heat[0], 0.4) : alpha(c.heat[2], 0.3 + (i - 3) * 0.25); g.stroke(p) })
  })
  if (!cold && cut > x0 + 2 && cut < xd) { // şu an yanan uç
    const t = S[Math.round(((cut - x0) / (xd - x0)) * n)], r = t[2] + 13
    g.globalCompositeOperation = dark ? "lighter" : "source-over"; g.fillStyle = stops(g.createRadialGradient(cut, t[1], 0, cut, t[1], r), [[0, dark ? "rgba(255,236,170,.85)" : "rgba(255,244,206,.95)"], [0.4, alpha(c.heat[0], 0.45)], [1, alpha(c.heat[0], 0)]]); g.fillRect(cut - r, t[1] - r, r * 2, r * 2)
  }
  g.restore()
}
