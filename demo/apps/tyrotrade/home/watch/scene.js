// Sahnenin motoru: biçimleri yumuşak değiştirir, katmanları (su, çizgiler, canlı olanlar) üst üste koyar. React yalnız ne gösterileceğini söyler.
// Hareket bitince döngü durur; sürüklerken yalnız canlı katman yeniden çizilir.
import { money } from "@tyro/ui"
import { layoutOf } from "./layout.js"
import { AT, blend, nodesOf, shapeOf, trace, yAt } from "./geo.js"
import { cutWater } from "./depth.js"
import { alpha, mix, palette, smooth, stops } from "./ink.js"
import { axis, fuse, laycan, names, wake } from "./paint.js"
import { flame, flameBox } from "./flame.js"
import { veil } from "./veil.js"
import { forget, label, placesOf, price, priceAt, timeLeft, widthOf } from "./labels.js"
import { hull } from "./hull.js"

const MOVE = 760, OPEN = 1300
const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2)
const scaleOf = ([from, to, left, right], w) => { const k = (w - left - right) / (to - from), x = (t) => left + (t - from) * k; x.invert = (p) => from + (p - left) / k; return x }

export function createScene(el, onPlace) {
  const g = el.getContext("2d"), lines = document.createElement("canvas"), cur = new Map(), from = new Map(), to = new Map(), soft = new Map()
  let P = null, L = null, c = null, view = null, vFrom = null, vTo = null, tw = 1, t0 = 0, born = 0, water = null, was = null, wet = 1, wetAt = 0, sig = "", who = "", stale = true, dim = 0, id = 0, x = null, places = [], tails = new Map(), ends = new Map()
  const kick = () => { if (!id && view) id = requestAnimationFrame(frame) }
  const big = () => (P.w > 1400 && !P.phone ? 1.12 : 1)
  const wide = (s) => big() * (widthOf(g, `620 12px ${c.font}`, s.label) + (s.stage === "open" ? 0 : 6 + widthOf(g, `440 11.5px ${c.font}`, s.to)) + (s.needs[0]?.kind === "laycan" ? 50 : 0)) + 44
  const orbOf = () => ({ x: x(P.now), y: P.phone ? 122 : L.top - 42 })

  function set(next) {
    const last = P
    P = next
    if (!P.w || !P.h) return
    const sized = !last || last.w !== P.w || last.h !== P.h, themed = !c || last?.dark !== P.dark
    if (themed) c = palette(el, P.dark)
    if (sized) { for (const q of [el, lines]) { q.width = Math.round(P.w * P.dpr); q.height = Math.round(P.h * P.dpr) } }
    if (sized || themed || last.groups !== P.groups || last.span !== P.span || last.pad !== P.pad || last.now !== P.now) retarget(sized && last, !sized && last?.span.from === P.span.from && last.span.to === P.span.to && last.pad.left === P.pad.left)
    if (themed) { stale = true; recut(true) }
    kick()
  }
  function retarget(jump, calm) {
    const crew = P.groups.flatMap((q) => q.ships.map((s) => s.id)).sort().join()
    L = layoutOf({ ...P, wide, prev: calm && crew === who ? L?.keep : null }); who = crew
    const live = new Map(P.groups.flatMap((q) => q.ships).map((s) => [s.id, s])), first = !view
    for (const [k, v] of cur) from.set(k, Float64Array.from(v))
    for (const k of to.keys()) if (!live.has(k)) { to.set(k, Float64Array.from(to.get(k))); to.get(k)[AT.show] = 0 }
    for (const [k, s] of live) { const v = shapeOf(s, L.lane[k]); to.set(k, v); if (!cur.has(k)) { const z = Float64Array.from(v); z[AT.show] = first ? 1 : 0; from.set(k, z); cur.set(k, Float64Array.from(z)) } }
    vFrom = view ?? null; vTo = [P.span.from, P.span.to, P.pad.left, P.pad.right]
    const t = performance.now()
    if (first) born = P.calm ? -1e9 : 0 // ilk karede başlar: suyun kesilmesi açılıştan yemesin
    if (first || jump || P.calm) { tw = 1; view = vTo; for (const [k, v] of to) cur.set(k, Float64Array.from(v)); x = scaleOf(view, P.w) } else { tw = 0; t0 = t }
    stale = true; recut(first || jump)
  }
  /** Suyu yalnız biçim gerçekten değişince yeniden keser; eskisiyle yenisi yumuşak geçer */
  function recut(now) {
    const tx = scaleOf(vTo, P.w), key = `${P.w}|${P.h}|${P.dark}|${P.phone}|` + [...to].map(([, v]) => `${v[AT.show]}${Math.round(tx(v[AT.bl]) / 3)},${Math.round(tx(v[AT.notice]) / 3)},${Math.round(tx(v[AT.in0]) / 3)},${Math.round(v[AT.yA])},${Math.round(v[AT.yL])}`).join(";")
    if (key === sig) return
    sig = key
    const { top, bottom } = L, H = bottom - top
    // Satırlı düzende her satır kâğıda oyulmuş bir kanal; gemi nerede duruyorsa orada derin
    const row = (y) => { const q = L.rows.find((z) => y >= z.lo - z.pad && y <= z.hi + z.pad); return q ? smooth((y - q.lo + q.pad) / (q.pad * 1.5)) * smooth((q.hi + q.pad - y) / (q.pad * 1.5)) : 0 }
    const coast = L.rows ? (y) => 0.34 * row(y) - 0.16 : (y) => 0.44 * smooth((y - top - H * 0.02) / (H * 0.3)) * smooth((bottom - H * 0.02 - y) / (H * 0.2))
    was = now || P.calm ? null : water; wet = was ? 0 : 1; wetAt = performance.now()
    water = cutWater({ w: P.w, h: P.h, dpr: P.dpr, shapes: [...to.values()], x: tx, orb: { x: tx(P.now), y: P.phone ? 122 : top - 42 }, base: coast, mask: L.rows ? row : null, heavy: L.rows ? 0.8 : 0.72, narrow: L.rows && !P.phone, floor: bottom + (P.phone ? 40 : 14), dark: P.dark, c, clear: L.rows ? null : { w: 300, h: 172 } })
  }

  function frame(t) {
    id = 0
    let busy = false
    if (tw < 1) {
      tw = Math.min(1, (t - t0) / MOVE); const e = ease(tw)
      for (const [k, v] of to) { blend(from.get(k) ?? v, v, e, cur.get(k)); if (tw === 1 && !v[AT.show]) { to.delete(k); cur.delete(k); from.delete(k) } }
      view = vTo.map((v, i) => mix(vFrom[i], v, e)); stale = true; busy = true
    }
    x = scaleOf(view, P.w)
    if (wet < 1) { wet = Math.min(1, (t - wetAt) / 620); busy ||= wet < 1; if (wet === 1) was = null }
    if (!born) born = t
    const r = Math.min(1, Math.max(0, (t - born) / OPEN)); busy ||= r < 1
    const want = P.hover ? 1 : P.open ? 0.62 : 0; dim = P.calm || Math.abs(want - dim) < 0.01 ? want : dim + (want - dim) * 0.24; busy ||= dim !== want
    if (paint(r)) busy = true
    onPlace(placeOf(r))
    if (busy) kick()
  }

  function paint(r) {
    const { w, h, dpr, now } = P, T = P.at ?? now, orb = orbOf(), s = { g, w, h, x, now, T, dark: P.dark, c, heat: smooth((r - 0.2) / 0.8) }, ships = P.groups.flatMap((q) => q.ships), moved = P.at != null
    const order = [...ships].sort((a, b) => a.risk.total - b.risk.total || (a.stage === "done" ? -1 : 0)), on = (q) => q.id === P.hover || q.id === P.open
    if (stale) {
      const q = lines.getContext("2d"), z = { ...s, g: q }
      q.setTransform(dpr, 0, 0, dpr, 0, 0); q.clearRect(0, 0, w, h)
      for (const q1 of order) wake(z, cur.get(q1.id), q1, { calm: !q1.needs.length })
      for (const [k, v] of cur) if (!ships.some((q1) => q1.id === k)) wake(z, v, P.ghosts.get(k), { calm: true })
      const edge = L.rows && !P.phone ? 176 : 90
      q.save(); q.globalCompositeOperation = "destination-out"; q.fillStyle = stops(q.createLinearGradient(edge * (L.rows ? 0.62 : 0.2), 0, edge, 0), [[0, "#000"], [1, "rgba(0,0,0,0)"]]); if (!P.phone) q.fillRect(0, 0, edge, h); q.restore()
      stale = false
    }
    // Önce yerler: alevlerin ucu, rakamlar, adlar. Çizgiler yazıya yer açsın.
    ends.clear(); tails.clear()
    for (const q of order) { const e = flameBox(s, cur.get(q.id), q); if (e) ends.set(q.id, e) }
    if (!P.phone) for (const q of order) if (ends.has(q.id) && q.stage !== "done" && q.risk.total > 0) tails.set(q.id, priceAt(s, ends.get(q.id), money(cur.get(q.id)[AT.total] * s.heat, "USD"), (L.rows ? 12.5 : 15) * big()))
    places = placesOf({ g, x, T, now, w, c, shapes: cur, ships, byPort: !!L.rows && !P.phone, phone: P.phone, moved, right: P.pad.right, big: big(), prices: tails })
    let drift = false
    for (const p of places) {
      const gap = p.ly - p.y, had = soft.get(p.id), next = had == null || P.calm || tw < 1 ? gap : had + (gap - had) * 0.28
      if (Math.abs(next - gap) > 0.3) drift = true
      soft.set(p.id, next); p.ly = p.y + next
    }
    g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, w, h)
    const weak = 1 - 0.72 * dim, axisY = L.bottom + 20, shy = (p) => p.v[AT.show] * (moved && T < now && p.when === "before" && !on(p.s) ? 0.38 : 1)
    if (was) g.drawImage(was, 0, 0, w, h)
    g.globalAlpha = was ? smooth(wet) : 1; if (water) g.drawImage(water, 0, 0, w, h)
    g.globalAlpha = 1 - 0.7 * dim; g.drawImage(lines, 0, 0, w, h); g.globalAlpha = 1
    // Öne çıkan gemi: çizgisi yeniden, güçlü
    for (const q of order) if (on(q) && dim > 0.02) wake(s, cur.get(q.id), q, { a: Math.min(1, dim * 1.6), strong: true })
    if (!P.phone && water) veil(g, [...places.filter((p) => !p.off).map((p) => ({ id: p.id, x: p.lx - 8, y: p.ly - 10 * p.big, w: p.w + 16, h: 20 * p.big, a: 0.92 * shy(p) })), ...[...tails].filter(([k]) => !places.find((p) => p.id === k)?.inline).map(([k, q]) => ({ id: k + "$", x: q.x - 7, y: q.y - 12, w: q.w + 14, h: 24 }))], water, w, dpr, c.paper)
    names(s, L, P.phone); axis(s, axisY, P.weeks, P.phone); if (P.phone) axis(s, L.top - 30, P.weeks, true, orb.x)
    beam(orb, axisY)
    for (const q of order) { const v = cur.get(q.id), a = on(q) ? 1 : weak; laycan(s, v, q, a); fuse(s, v, q, a); flame(s, v, q, ends.get(q.id), a, on(q)) }
    for (const [k, v] of cur) if (!ships.some((q) => q.id === k)) flame(s, v, P.ghosts.get(k), flameBox(s, v, P.ghosts.get(k)))
    if (T !== now) { g.save(); const px = x(T); g.strokeStyle = stops(g.createLinearGradient(0, L.top - 30, 0, axisY), [[0, alpha(c.ink, 0)], [0.1, alpha(c.ink, 0.55)], [1, alpha(c.ink, 0.55)]]); g.lineWidth = 1; g.beginPath(); g.moveTo(px, L.top - 30); g.lineTo(px, axisY); g.stroke(); g.restore() }
    for (const p of [...places].sort((a, b) => a.need - b.need)) {
      const a = (on(p.s) ? 1 : weak) * shy(p), hot = p.s.clock?.over && !p.s.handled && p.when === "on"
      if (p.when !== "after" && p.x > -30 && !(p.id === P.hover && P.ride)) { g.save(); g.globalAlpha = a; hull(g, { x: p.x, y: p.y - Math.max(0, p.hw - 1), size: p.size, tone: c.ink, rim: c.hi, paper: c.paper, night: P.dark, ghost: p.s.stage === "open", glow: hot ? alpha(c.heat[1], 0.9) : null }); g.restore() }
      if (p.s.handled && p.when === "on") tick(p, a)
      if (p.s.nudged && p.when === "on") ping(p, a)
      if (!P.phone && !(p.id === P.hover && P.ride && Math.abs(x(P.ride) - p.lx - p.w / 2) < p.w / 2 + 44)) label(s, p, a, on(p.s))
    }
    if (!P.phone) for (const q of order) { const a = on(q) ? 1 : weak, t = tails.get(q.id); if (!moved) timeLeft(s, cur.get(q.id), now, a); if (t && !places.find((p) => p.id === q.id)?.inline) price(s, t, a) }
    ride()
    if (r < 1) dawn(orb, r)
    return drift
  }
  /** Açılış: küre yanar, ışığı tek dalgada bütün denize yayılır. Alevler ışık geçerken tutuşur. */
  function dawn(orb, r) {
    const { w, h } = P, R = 40 + Math.hypot(Math.max(orb.x, w - orb.x), h - orb.y) * 1.7 * (1 - (1 - r) ** 2.4), lamp = (list) => stops(g.createRadialGradient(orb.x, orb.y, 0, orb.x, orb.y, R), list)
    g.save(); g.globalCompositeOperation = "destination-in"; g.fillStyle = lamp([[0, "#000"], [0.58, "#000"], [1, "rgba(0,0,0,0)"]]); g.fillRect(0, 0, w, h)
    g.globalCompositeOperation = "source-atop"; g.globalAlpha = (1 - r) ** 1.8; const tone = P.dark ? c.light : c.hi; g.fillStyle = lamp([[0, alpha(c.hi, 0.6)], [0.3, alpha(tone, 0.1)], [0.6, alpha(tone, 0.14)], [0.78, alpha(tone, 0.5)], [1, alpha(tone, 0)]]); g.fillRect(0, 0, w, h); g.restore()
  }
  /** Şimdi çizgisi: küreden düşen ışık. Telefonda gemi adının yanından geçerken kısılır. */
  function beam(orb, bottom) {
    const runs = P.phone ? [[orb.y, L.rows[0]?.lo - 12 || bottom], ...L.rows.map((q, i) => [q.lo - 12, i < L.rows.length - 1 ? q.bottom + 4 : bottom])] : [[orb.y, bottom]]
    g.save(); if (P.dark) g.globalCompositeOperation = "lighter"
    const ray = (list) => stops(g.createLinearGradient(0, orb.y, 0, orb.y + Math.min(520, bottom - orb.y)), list), line = (parts, wide, tone, a = 1) => { g.lineWidth = wide; g.strokeStyle = tone; g.globalAlpha = a; g.beginPath(); for (const [p, q] of parts) { g.moveTo(orb.x, p); g.lineTo(orb.x, q) } g.stroke() }, all = [[orb.y, bottom]]
    line(all, 11, ray([[0, alpha(c.hi, 0.3)], [0.3, alpha(c.hi, 0.1)], [1, alpha(c.hi, 0.03)]]))
    line(all, 4.5, ray([[0, alpha(c.hi, 0.8)], [1, alpha(c.hi, P.dark ? 0.2 : 0.5)]]), P.phone ? 0.28 : 1)
    if (P.phone) line(all, 1.5, c.light, 0.16)
    line(runs, 1.5, ray([[0, P.dark ? "#eaf7ff" : c.light], [0.16, c.light], [1, c.light]]))
    g.restore()
  }
  /** İmleçle yürüyen gemi: o çizginin üstünde, o anda */
  function ride() {
    const q = P.hover && P.ride && places.find((p) => p.id === P.hover)
    if (!q) return
    const n = nodesOf(q.v), t = Math.min(q.v[AT.end], Math.max(q.v[AT.load], P.ride)), px = x(t), y = yAt(n, t)
    g.save(); g.strokeStyle = alpha(c.ink, 0.28); g.setLineDash([2, 4]); g.beginPath(); g.moveTo(px, y); g.lineTo(px, L.bottom + 20); g.stroke(); g.setLineDash([])
    g.fillStyle = c.paper; g.strokeStyle = c.light; g.lineWidth = 2; g.beginPath(); g.arc(px, y, 4, 0, 7); g.fill(); g.stroke()
    hull(g, { x: px, y: y - 5, size: P.phone ? 54 : 74, tone: c.ink, rim: c.hi, paper: c.paper, night: P.dark, ghost: q.s.stage === "open" }); g.restore()
  }
  function tick(p, a) { const px = p.x, y = p.y - p.size * 0.62; g.save(); g.globalAlpha = a; g.strokeStyle = c.core; g.lineWidth = 2; g.lineCap = "round"; g.lineJoin = "round"; g.beginPath(); g.moveTo(px - 4, y); g.lineTo(px - 1, y + 3); g.lineTo(px + 5, y - 4); g.stroke(); g.restore() }
  /** Acente uyarıldı: gemiden çıkan sinyal */
  function ping(p, a) { g.save(); g.globalAlpha = a; g.strokeStyle = c.light; g.lineWidth = 1.5; g.lineCap = "round"; for (const q of [5, 9, 13]) { g.globalAlpha = a * (1.1 - q / 15); g.beginPath(); g.arc(p.x - p.size * 0.38, p.y - p.size * 0.46, q, -2.5, -1.1); g.stroke() } g.restore() }

  function placeOf(r) {
    const T = P.at
    return { orb: orbOf(), when: T == null ? null : { x: x(T), y: L.bottom + 20 }, rows: P.phone ? L.rows : null, show: smooth((r - 0.5) / 0.4),
      knobs: [...cur].filter(([k]) => P.knobs.includes(k)).map(([k, v]) => ({ id: k, x: x(v[AT.in1]), y: mix(v[AT.yA], v[AT.yB], 0.5) })) }
  }
  /** Ekrandaki yer → gemi. Adı, gövdesi ya da çizgisi. */
  function hit(px, py, reach = 12) {
    let best = null, near = reach
    for (const p of places) {
      if (P.phone || p.off) continue
      if (px > p.lx - 4 && px < p.lx + p.w + 4 && Math.abs(py - p.ly) < 8) return { id: p.id, t: P.at ?? P.now, name: true }
    }
    for (const q of P.groups.flatMap((z) => z.ships)) {
      const v = cur.get(q.id)
      if (!v) continue
      const pts = trace(nodesOf(v), x, 9, -Infinity, Infinity, 5), e = ends.get(q.id)
      for (const [a, b] of pts) { const d = Math.hypot(a - px, b - py) - (e && a > x(v[AT.due]) ? e.r * 0.6 : 0); if (d < near) { near = d; best = { id: q.id, t: x.invert(px) } } }
      if (e && Math.hypot(e.tip + 24 - px, (e.y - py) * 2) < 34) { near = 0; best = { id: q.id, t: x.invert(Math.min(px, e.x)) } }
    }
    return best
  }
  /** TYRO'nun ışık tutacağı yer: gemi, adı ve varsa alevi */
  function rect(k) {
    const p = places.find((q) => q.id === k), e = ends.get(k)
    if (!p) return null
    const xs = [p.x - p.size / 2, p.x + p.size / 2], ys = [p.y - p.size * 0.5, p.y + 8]
    if (!P.phone) { xs.push(p.lx, p.lx + p.w); ys.push(p.ly - 9, p.ly + 9) } else { const r = L.rows.find((q) => q.ships.some((z) => z.id === k)); if (r) return { left: 6, top: r.top + 2, width: P.w - 12, height: r.bottom - r.top - 4 } }
    if (e && p.s.risk.total > 0 && p.s.stage !== "done") { xs.push(x(p.v[AT.due]), e.tip + (places.find((q) => q.id === k).inline ? 0 : (tails.get(k)?.w ?? 0) + 10)); ys.push(p.v[AT.yA] - 12, e.y + e.r) }
    const l = Math.max(0, Math.min(...xs)), t = Math.min(...ys)
    return { left: l, top: t, width: Math.min(P.w, Math.max(...xs)) - l, height: Math.max(...ys) - t }
  }
  return { set, hit, rect, yOf: (k, t) => yAt(nodesOf(cur.get(k)), t), timeAt: (px) => x.invert(px), xAt: (t) => x(t), repaint: () => { if (!P?.w) return; forget(); retarget(false); kick() }, destroy: () => { cancelAnimationFrame(id); P = null; view = null } }
}
