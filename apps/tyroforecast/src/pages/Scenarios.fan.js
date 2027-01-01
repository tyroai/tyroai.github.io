// Işık konisinin malzemesi: her senaryonun plandan birikerek ayrılışı. Uç noktası tam olarak dünyanın toplam farkıdır.
import { clamp, curve, linear, sum, ticks } from "@tyro/ui"
import { MONTHS, N, SPLIT, aheadOf } from "../ufuk/calendar.js"
import { alpha, light2d } from "../ufuk/paint.js"
import { LEVERS, scenarioWorld } from "../state/index.js"

/** Haftanın ufka giren payı (ufuk takvim ayıyla biter) */
const shares = (m) => { const keys = new Set(MONTHS.slice(0, m).map((x) => x.key)); return Array.from({ length: aheadOf(m) }, (_, i) => sum(SPLIT[N + i], ([k, f]) => (keys.has(k) ? f : 0))) }
const pile = (v, base, share) => { const o = new Float64Array(share.length + 1); for (let i = 0; i < share.length; i++) o[i + 1] = o[i] + (v[i] - base[i]) * share[i]; return o }
/** Ucu `end` değerine oturt: hafta yuvarlaması çizgiye eşit dağılır */
const seat = (o, end) => { const h = o.length - 1, e = (end - o[h]) / h; return o.map((x, i) => x + e * i) }

/** [{ id, mid, paths, ends }] + hedef. Sıfır: plan. */
export function fanOf(plan, list, sel, unit, m) {
  const share = shares(m), base = plan.weekly(sel, unit), P = plan.sums(sel, unit, m)
  const beams = list.map(({ id, w }) => {
    const end = w.sums(sel, unit, m).mid - P.mid, mid = seat(pile(w.weekly(sel, unit), base, share), end), raw = w.run(sel, unit).paths.map((p) => pile(p, base, share))
    const last = raw.map((p) => p[p.length - 1]).sort((a, b) => a - b), slip = end - (last[79] + last[80]) / 2, h = share.length
    const paths = Array.from(raw, (p) => p.map((x, i) => x + (slip * i) / h))
    return { id, mid, paths, ends: last.map((x) => x + slip), end }
  })
  const goal = unit === "kar" ? null : seat(pile(plan.goal(sel, unit), base, share), P.target - P.mid)
  return { beams, goal, h: share.length, plan: P.mid }
}
/** İki koni arasında yumuşak geçiş (aynı boydaysa) */
export function blend(a, b, t) {
  if (t >= 1 || !a || a.h !== b.h) return b
  const mix = (p, q) => q.map((x, i) => p[i] + (x - p[i]) * t)
  return { ...b, goal: b.goal && a.goal ? mix(a.goal, b.goal) : b.goal, beams: b.beams.map((n) => { const o = a.beams.find((x) => x.id === n.id) ?? { mid: n.mid.map(() => 0), paths: n.paths.map((p) => p.map(() => 0)), ends: n.ends.map(() => 0) }; return { ...n, mid: mix(o.mid, n.mid), ends: mix(o.ends, n.ends), paths: n.paths.map((p, j) => (j % 2 && !n.lit ? p : mix(o.paths[j], p))) } }) }
}
/** room: küre kahraman rakamın altında kalsın diye sıfırın üstünde açılan pay */
export function domainOf({ beams, goal }, room = 1) {
  const all = [0, ...beams.flatMap((b) => [b.ends[11], b.ends[148]]), ...(goal ?? [])], a = Math.min(...all), b = Math.max(...all), r = Math.max(b - a, 1)
  const lo = a - r * 0.05
  return [lo, Math.max(b + r * 0.05, lo - lo * room)]
}

/**
 * Ucu çekince kollar ne olmalı? Oynanabilen üç kolun (kampanya, büyüme, fiyat) en az yer değiştiren bileşimi.
 * Kur dışarıdan gelir, dokunulmaz. table bir kez hesaplanır; her kare yalnız arama yapar.
 */
export function seeker(x, s, sel, unit, m) {
  const L = x.levers, at = (p) => scenarioWorld({ ...x, levers: { ...L, ...p } }, s).sums(sel, unit, m).mid, now = at({}), g = LEVERS.find((l) => l.id === "buyume"), f = LEVERS.find((l) => l.id === "fiyat")
  const ks = Array.from({ length: 13 }, (_, k) => [k, at({ kampanya: k }) / now]), slope = (at({ buyume: L.buyume + 0.01 }) / now - 1) / 0.01
  const fs = Array.from({ length: 16 }, (_, i) => Math.round((f.min + i * 0.02) * 100) / 100).map((p) => [p, at({ fiyat: p }) / now]), bs = Array.from({ length: 26 }, (_, i) => Math.round((g.min + i * 0.01) * 100) / 100)
  return (goal) => {
    let best = null, cost = Infinity
    for (const [k, a] of ks) for (const [p, c] of fs) for (const b of bs) {
      const v = now * a * c * (1 + slope * (b - L.buyume)), d = (Math.abs(v - goal) / now) * 900 + Math.abs(k - L.kampanya) / 7 + Math.abs(b - L.buyume) * 34 + Math.abs(p - L.fiyat) * 42
      if (d < cost) { cost = d; best = { kampanya: k, fiyat: p, buyume: b } }
    }
    return { ...L, ...best }
  }
}

// ── Çizim ──
const grad = (g, x0, y0, x1, y1, list) => { const q = g.createLinearGradient(x0, y0, x1, y1); for (const [t, c] of list) q.addColorStop(clamp(t, 0, 1), c); return q }
/** s: { g, w, h, x, y, wall, orb, top, base, dark, c, reveal } */
export function paintFan(s, fan, focus, format, bump) {
  const { g, w, h, x, y, wall, orb, top, base, dark, c, reveal } = s, edge = orb.x + (wall - orb.x) * reveal, way = (v) => curve(Array.from(v, (q, i) => [x(i), y(q)]))
  // Lamba: küreden duvara açılan ışık havuzu
  const R = wall - orb.x, cone = light2d(w, h, (q) => {
    const p = q.createRadialGradient(orb.x, orb.y, 4, orb.x, orb.y, R * 1.04); p.addColorStop(0, alpha(c.hi, dark ? 0.42 : 0.7)); p.addColorStop(0.35, alpha(c.hi, dark ? 0.13 : 0.25)); p.addColorStop(1, alpha(c.hi, dark ? 0.04 : 0.07))
    q.fillStyle = p; q.fillRect(0, 0, wall, h); q.globalCompositeOperation = "destination-in"
    const k = q.createConicGradient(-Math.PI, orb.x, orb.y); for (const [t, a] of [[0, 0], [0.3, 0], [0.4, 0.7], [0.5, 1], [0.6, 0.7], [0.7, 0], [1, 0]]) k.addColorStop(t, `rgba(0,0,0,${a})`)
    q.fillStyle = k; q.fillRect(0, 0, w, h)
    q.fillStyle = grad(q, 0, top - 56, 0, base + 40, [[0, "rgba(0,0,0,0)"], [0.12, "rgba(0,0,0,.25)"], [0.42, "#000"], [0.6, "#000"], [0.88, "rgba(0,0,0,.25)"], [1, "rgba(0,0,0,0)"]]); q.fillRect(0, 0, w, h)
  })
  g.save(); g.globalAlpha = reveal; g.drawImage(cone, 0, 0, w, h)
  const halo = g.createRadialGradient(orb.x, orb.y, 6, orb.x, orb.y, 120); halo.addColorStop(0, alpha(c.hi, dark ? 0.5 : 0.75)); halo.addColorStop(1, alpha(c.hi, 0)); g.fillStyle = halo; g.fillRect(orb.x - 120, orb.y - 120, 240, 240); g.restore()
  g.save(); g.beginPath(); g.rect(orb.x - 30, 0, edge - orb.x + 30, h); g.clip(); g.lineJoin = "round"; g.lineCap = "round"
  const lit = fan.beams.find((b) => b.id === focus), line = (d, tone, width, dash = []) => { g.setLineDash(dash); g.strokeStyle = tone; g.lineWidth = width; g.stroke(new Path2D(d)); g.setLineDash([]) }
  for (const b of fan.beams) if (b !== lit) { for (let j = 0; j < 160; j += 4) line(way(b.paths[j]), alpha(c.ink3, dark ? 0.3 : 0.24), 0.9) }
  if (lit) {
    // Planla arasındaki alan: kazanç ışık, kayıp kül
    const up = lit.mid[fan.h] >= 0, zero = `L${x(fan.h)} ${y(0)}L${orb.x} ${orb.y}Z`
    g.save(); if (dark) g.globalCompositeOperation = "lighter"
    const tone = grad(g, orb.x, 0, wall, 0, [[0, alpha(c.hi, dark ? 0.5 : 0.75)], [0.5, alpha(c.light, dark ? 0.15 : 0.2)], [1, alpha(c.light, dark ? 0.1 : 0.14)]])
    for (let j = 0; j < 160; j++) line(way(lit.paths[j]), tone, 1.05)
    g.restore()
    g.fillStyle = up ? grad(g, orb.x, 0, wall, 0, [[0, alpha(c.hi, 0)], [1, alpha(c.hi, dark ? 0.34 : 0.6)]]) : grad(g, orb.x, 0, wall, 0, [[0, alpha(c.ink4, 0)], [1, alpha(c.ink4, dark ? 0.5 : 0.42)]]); g.fill(new Path2D(way(lit.mid) + zero))
  }
  line(`M${orb.x} ${orb.y}L${wall} ${y(0)}`, alpha(c.paper, 0.8), 5); line(`M${orb.x} ${orb.y}L${wall} ${y(0)}`, dark ? "#c9cad6" : "#8b8c99", 1.7)
  for (const b of fan.beams) if (b !== lit) { line(way(b.mid), alpha(c.paper, 0.7), 4); line(way(b.mid), c.ink3, 1.9) }
  if (lit) { g.save(); g.shadowColor = alpha(c.hi, 0.95); g.shadowBlur = 16; line(way(lit.mid), alpha(c.hi, 0.8), 6); g.restore(); line(way(lit.mid), c.core, 2.3) }
  if (fan.goal) { line(way(fan.goal), alpha(c.paper, 0.7), 4); line(way(fan.goal), c.ink, 1.35, [6, 5]) }
  // Açılışta ışığın ucu karanlığa erir
  if (reveal < 1) { const d = 30 + 190 * Math.sin(Math.PI * reveal); g.globalCompositeOperation = "destination-out"; g.fillStyle = grad(g, edge - d, 0, edge, 0, [[0, "rgba(0,0,0,0)"], [1, "#000"]]); g.fillRect(edge - d, 0, d + 2, h) }
  g.restore()
  // Taşan teller yukarıda ve aşağıda erir
  const far = Math.min(h, base + 150)
  g.save(); g.globalCompositeOperation = "destination-out"
  g.fillStyle = grad(g, 0, 0, 0, top + 26, [[0, "#000"], [0.45, "#000"], [1, "rgba(0,0,0,0)"]]); g.fillRect(orb.x + 130, 0, w, top + 26)
  g.fillStyle = grad(g, 0, base - 26, 0, far, [[0, "rgba(0,0,0,0)"], [0.22, "#000"], [1, "#000"]]); g.fillRect(0, base - 26, w, h - base + 26); g.restore()
  // Değer yazıları: uçlara değmeden, kâğıt halesiyle
  const ends = [0, ...fan.beams.map((b) => b.mid[fan.h]), ...(fan.goal ? [fan.goal[fan.h]] : [])].map(y)
  g.save(); g.font = `460 10.5px ${c.font}`; g.textAlign = "right"; g.lineJoin = "round"; g.globalAlpha = reveal
  for (const t of ticks(...y.domain, w < 600 ? 3 : 4)) { const yy = y(t); if (!t || yy < top + 8 || yy > base - 8 || ends.some((q) => Math.abs(q - yy) < 15)) continue; const text = (t > 0 ? "+" : "") + format(t); g.strokeStyle = alpha(c.paper, 0.85); g.lineWidth = 4; g.strokeText(text, wall - 12, yy + 4); g.fillStyle = c.ink3; g.fillText(text, wall - 12, yy + 4); g.strokeStyle = c.ink4; g.lineWidth = 1; g.beginPath(); g.moveTo(wall - 6, yy); g.lineTo(wall, yy); g.stroke() }
  g.restore()
  g.save(); g.beginPath(); g.rect(wall - 2, top - 8, w - wall, base - top + 16); g.clip(); wallOf(s, fan, lit, bump); g.restore()
}
/** Duvar: ışığın düştüğü yer. Her demetin lekesi olasılığın biçimi; hedefin üstünde kalan pay aydınlık */
function wallOf({ g, y, wall, top, base, dark, c, reveal }, fan, lit, W) {
  const k = Math.max(0, (reveal - 0.72) / 0.28)
  g.fillStyle = grad(g, wall, 0, wall + 22, 0, [[0, dark ? "rgba(0,0,0,.5)" : "rgba(15,15,28,.1)"], [1, "rgba(15,15,28,0)"]]); g.globalAlpha = 0.9; g.fillRect(wall, top, 22, base - top); g.globalAlpha = 1
  g.strokeStyle = grad(g, 0, top, 0, base, [[0, alpha(c.ink4, 0)], [0.12, c.ink4], [0.88, c.ink4], [1, alpha(c.ink4, 0)]]); g.lineWidth = 1.5; g.beginPath(); g.moveTo(wall, top); g.lineTo(wall, base); g.stroke()
  if (!k) return
  const shapes = fan.beams.map((b) => {
    const n = b.ends.length, bw = Math.max(1, (b.ends[143] - b.ends[16]) / 7), pts = [], a = b.ends[0] - bw * 1.6, z = b.ends[n - 1] + bw * 1.6; let peak = 0
    for (let q = 0; q <= 60; q++) { const v = a + ((z - a) * q) / 60; let d = 0; for (const e of b.ends) d += Math.exp(-0.5 * ((v - e) / bw) ** 2); peak = Math.max(peak, d); pts.push([d, y(v)]) }
    const top2 = curve(pts.map(([d, yy]) => [yy, d / peak])) // eğri dikey kurulur, sonra eksen çevrilir
    return { b, d: top2.replace(/(-?[\d.e-]+) (-?[\d.e-]+)/g, (_, p, q) => `${wall + q * W * k} ${p}`), lo: y(a), hi: y(z) }
  })
  for (const { b, d, lo, hi } of shapes.filter((q) => q.b !== lit)) { const body = new Path2D(`${d}L${wall} ${hi}L${wall} ${lo}Z`); g.fillStyle = alpha(c.ink3, dark ? 0.12 : 0.08); g.fill(body); g.strokeStyle = alpha(c.ink3, 0.55); g.lineWidth = 1; g.stroke(new Path2D(d)) }
  const me = shapes.find((q) => q.b === lit)
  if (!me) return
  const body = new Path2D(`${me.d}L${wall} ${me.hi}L${wall} ${me.lo}Z`), cut = fan.goal ? y(fan.goal[fan.h]) : base
  g.fillStyle = alpha(c.light, dark ? 0.26 : 0.2); g.fill(body)
  g.save(); g.beginPath(); g.rect(wall, 0, W + 30, Math.max(0, cut)); g.clip(); g.shadowColor = alpha(c.hi, 0.9); g.shadowBlur = 20; g.fillStyle = grad(g, wall, 0, wall + W, 0, [[0, c.hi], [1, c.light]]); g.fill(body); g.restore()
  g.strokeStyle = c.light; g.lineWidth = 1.2; g.stroke(new Path2D(me.d))
}
/** Duvardaki adlar üst üste binmesin: sıra korunur, aralık en az `gap` */
export function spread(list, gap, lo, hi) {
  const a = list.map((q) => ({ ...q, t: q.y })).sort((p, q) => p.y - q.y)
  for (let r = 0; r < 60; r++) { for (let i = 1; i < a.length; i++) { const d = gap - (a[i].t - a[i - 1].t); if (d > 0) { a[i].t += d / 2; a[i - 1].t -= d / 2 } } a.forEach((q) => { q.t = clamp(q.t, lo, hi) }) }
  for (let i = a.length - 1; i > 0; i--) if (a[i].t - a[i - 1].t < gap) a[i - 1].t = a[i].t - gap
  return a
}
export const scaleOf = (h, [y0, y1], { left, wall, top, base }) => ({ x: linear([0, h], [left, wall]), y: linear([y0, y1], [base, top]) })
