// Sıradağın sahnesi: her ürün sisin içinde bir sırt. Aynı dağın iki yüzü var:
//   zaman: solu mürekkep (geçmiş), sağı ışık (beklenen); puslu tepe belirsizlik
//   yer (kabartma): yedi bölge yedi parsel; genişlik satış, tepe artan (ışık), çukur düşen (mürekkep) bölge
// Ölçü ürünün kendi yılıdır. Çizim ve hareket burada, React yalnız hedef verir.
import { clamp, isCalm } from "@tyro/ui"
import { N, REGIONS, seriesOf } from "../state/index.js"
import { alpha, mix, smooth } from "../ufuk/paint.js"
import { ball, blend } from "./Products.ball.js"

export const BACK = 60, AHEAD = 60, SPAN = BACK + AHEAD
const Q = REGIONS.length, FLOOR = 0.34, GRID = 7, ease = (t) => 1 - (1 - clamp(t, 0, 1)) ** 3
export const hump = (t) => (Math.abs(t) >= 1 ? 0 : (1 - t * t) ** 2)
/** Değişim → yerin kotu: artan tepe olur, düşen ovaya oyulur */
export const rise = (p) => clamp(p * 1.9, 0.03 - FLOOR, 1.3)

/** Ürünün sırtı: kendi ortalamasına oranla haftalık yükseklik { v, lo, hi, last, mean, run } */
export const ridgeOf = (w, sel, unit) => w.once(`sirt${unit}${sel.code}${sel.region ?? ""}`, () => {
  const { v: past } = seriesOf(sel, unit), run = w.run(sel, unit), line = [...past, ...run.mid], mean = past.slice(N - 52).reduce((a, b) => a + b, 0) / 52
  const soft = (a, i) => ((a[i - 1] ?? a[i]) + 2 * a[i] + (a[i + 1] ?? a[i])) / 4 / mean, many = (n, f) => Float32Array.from({ length: n }, (_, i) => f(i))
  return { mean, run, v: many(SPAN, (j) => soft(line, N - BACK + j)), last: many(SPAN, (j) => soft(line, N - BACK + j - 52)), lo: many(AHEAD, (i) => soft(run.lo, i)), hi: many(AHEAD, (i) => soft(run.hi, i)) }
})
/** Yay: { x, v } hedefe yürür; durunca true */
function pull(s, to, dt, k = 150, d = 23) {
  s.v += (k * (to - s.x) - d * s.v) * dt; s.x += s.v * dt
  if (Math.abs(to - s.x) < 2e-3 && Math.abs(s.v) < 2e-2) { s.x = to; s.v = 0; return true }
  return false
}
const spring = (x) => ({ x, v: 0 })
/** Bölgenin tonu: artan ışık, düşen mürekkep, yerinde sayan kum */
export const toneOf = (p, c, dark) => { const t = clamp(Math.abs(p) / 0.27, 0, 1) ** 0.85; return p >= 0 ? (dark ? blend(blend("#241d17", c.light, Math.min(1, t * 1.1)), c.hi, clamp((t - 0.7) / 0.9, 0, 0.3)) : blend("#ecdcc0", blend(c.light, c.hi, 0.42), t)) : blend(dark ? "#44444f" : "#cfcdd2", dark ? "#d5d5e2" : "#0d0d17", clamp(t * 1.25, 0, 1)) }

export function createRange(canvas, { onPlace }) {
  const S = { ridges: new Map(), order: [], pad: { l: 190, r: 90, top: 150, bottom: 120 }, back: spring(30), ahead: spring(52), right: spring(0), z: spring(99), ox: spring(0), sun: spring(1), face: spring(0), mist: spring(0), at: {}, lit: null, rest: null, look: { x: 0, y: 0 }, w: 0, h: 0, born: 0 }, calm = isCalm()
  let id = 0, last = 0
  const wake = () => { if (!id) { last = performance.now(); id = requestAnimationFrame(frame) } }
  const depth = (rank) => (S.order.length > 1 ? rank / (S.order.length - 1) : 0), tall = () => S.h - S.pad.bottom - S.pad.top
  /** Sıranın yeri: öndekiler seyrek, arkadakiler sık (bakış açısı) */
  const baseOf = (rank) => { const d = depth(rank); return S.h - S.pad.bottom - tall() * (d + 0.3 * d * (1 - d)) }
  const unitOf = (rank) => clamp(tall() * 0.125, 30, 76) * (1 - 0.24 * depth(rank))
  const xOf = () => { const r = S.w - S.pad.r * 0.55 - S.right.x, l = S.pad.l * 0.62, per = (r - l) / (S.back.x + S.ahead.x), ox = l + S.back.x * per, a = S.pad.l + 6, b = S.w - S.pad.r - S.right.x - 4, ed = [a]; (S.cols ?? REGIONS.map(() => 1 / Q)).forEach((f) => ed.push(ed[ed.length - 1] + f * (b - a))); const cell = (px) => { let q = -1; while (q < Q && px >= ed[q + 1]) q++; return q }; return { per, ox, r, a, ed, x: (j) => ox + (j + 0.5 - BACK) * per, inv: (px) => (px - ox) / per + BACK - 0.5, mid: (q) => (ed[q] + ed[q + 1]) / 2, wide: (q) => ed[q + 1] - ed[q], cell } }
  const at = (v, j) => { const i = clamp(Math.floor(j), 0, SPAN - 2), f = clamp(j - i, 0, 1), a = v[Math.max(0, i - 1)], b = v[i], c = v[i + 1], d = v[Math.min(SPAN - 1, i + 2)]; return b + 0.5 * f * (c - a + f * (2 * a - 5 * b + 4 * c - d + f * (3 * (b - c) + d - a))) }
  /** Ova: iki ucu toprağa iner */
  const plain = (X, px) => FLOOR * smooth((px - X.a + 26) / 70) * smooth((X.ed[Q] + 26 - px) / 70)
  const hills = (p, X, px) => { const q = X.cell(px); let s = plain(X, px); for (let i = Math.max(0, q - 1); i <= Math.min(Q - 1, q + 1); i++) s += p[i] * hump((px - X.mid(i)) / (Math.min(X.wide(i), 150) * 0.56)); return s }
  /** Sırtın o noktadaki yüksekliği (iki yüzün arası karışır) */
  const crestAt = (v, p, X, px, m) => (m <= 0 ? at(v, X.inv(px)) : m >= 1 ? hills(p, X, px) : mix(at(v, X.inv(px)), hills(p, X, px), m))

  function set(next) {
    const fresh = !S.order.length
    for (const k of ["pad", "c", "dark", "rest", "cols"]) if (next[k] !== undefined) S[k] = next[k]
    S.to = { ...S.to, ...next.to }
    if (next.rows) {
      S.order = next.rows.map((r) => r.code)
      next.rows.forEach((r, rank) => {
        const data = { ...ridgeOf(next.w, { code: r.code, region: next.region }, next.unit), p: r.parts.map((x) => x.h), tone: r.parts.map((x) => x.pulse), off: r.parts.map((x) => !!x.off) }
        const o = S.ridges.get(r.code) ?? { code: r.code, y: spring(baseOf(rank)), amp: spring(1), lift: spring(0), off: spring(0), v: data.v.slice(), lo: data.lo.slice(), hi: data.hi.slice(), p: Float32Array.from(data.p) }
        Object.assign(o, { rank, data, out: r.out, moving: true }); S.ridges.set(r.code, o)
      })
    }
    if (fresh) { S.born = calm ? -1e9 : performance.now(); S.z.x = S.order.length; for (const k of ["back", "ahead", "right", "face"]) S[k].x = S.to[k] ?? 0 }
    wake()
  }
  const size = (w, h) => { const first = !S.w, k = Math.min(2, devicePixelRatio || 1); Object.assign(S, { w, h, k }); canvas.width = Math.round(w * k); canvas.height = Math.round(h * k); if (first) { S.ridges.forEach((r) => { r.y.x = baseOf(r.rank) }); S.ox.x = xOf().ox } draw(performance.now()); wake() }
  /** Noktadaki sırt (ve kabartmada bölge): dururken görünen hâline göre, öne çıkan sırt imlecin altından kaçmasın */
  function hit(px, py) {
    const X = xOf(), m = S.to.face, n = S.order.length, q = X.cell(px), edge = px < S.pad.l * 0.8 || px > S.w - S.pad.r - S.right.x
    if (!n || py > S.h - S.pad.bottom + 16) return null
    for (let i = 0; i < n; i++) { const r = S.ridges.get(S.order[i]), b = baseOf(i), top = edge ? b - (baseOf(i) - baseOf(Math.min(n - 1, i + 1)) || 24) : b - Math.max(13, unitOf(i) * crestAt(r.data.v, r.data.p, X, px, m)); if (py >= top && py <= b + 6) return { code: S.order[i], region: m && !edge ? REGIONS[q] : undefined } }
    return null
  }
  const weekAt = (px) => Math.round(xOf().inv(px))
  /** Sırtın ya da hücrenin ekrandaki yeri (ışık hedefi) */
  const spot = (code, region) => { const r = S.ridges.get(code); if (!r || !S.w) return null; const X = xOf(), q = REGIONS.indexOf(region), u = unitOf(r.rank) * r.amp.x, peak = S.to.face ? FLOOR + Math.max(0, region ? r.p[q] : Math.max(...r.p)) : Math.max(...r.v.slice(BACK, BACK + Math.round(S.ahead.x))), top = Math.max(18, peak * u); return { left: region ? X.ed[q] : 16, top: r.y.x - top - 6, width: region ? X.wide(q) : S.w - 32 - S.right.x, height: top + 14 } }
  const crest = (code, px) => { const r = S.ridges.get(code), X = xOf(); return { x: px, y: r.y.x - unitOf(r.rank) * r.amp.x * crestAt(r.v, r.p, X, px, S.face.x) } }
  /** Dikey yerden sıraya (küre sürüklenirken): 0 en ön, n hepsinin ardı */
  const rankAt = (py) => { const n = S.order.length; for (let i = 0; i < n; i++) if (py > (baseOf(i) + baseOf(i + 1)) / 2) return i; return n }

  function frame(t) {
    const dt = Math.min(0.032, (t - last) / 1000); last = t
    let quiet = true
    const lit = S.lit && t - S.lit.t < 500 ? S.lit : null, to = lit ?? (S.at.code ? S.at : null), place = !!S.to.face, soft = !to && place ? S.rest : null, f = S.ridges.get((to ?? soft)?.code), n = S.order.length, region = place ? (to?.region ?? (f && S.worst?.(f.code)) ?? soft?.region) : null, step = (s, goal, k, d) => { if (calm) { s.x = goal; s.v = 0 } else if (!pull(s, goal, dt, k, d)) quiet = false }
    if (S.lit && !lit) S.lit = null; else if (lit) quiet = false
    for (const r of S.ridges.values()) {
      step(r.y, baseOf(r.rank), 120, 20)
      const ahead = f ? f.rank - r.rank : 0 // öndeki sırtlar eğilir, arkadaki açılır
      step(r.amp, f === r ? (soft ? 1.06 : 1.22) : ahead > 0 ? 1 - (soft ? 0.5 : 0.74) * Math.exp(-(ahead - 1) / (soft ? 2 : 3.4)) : 1)
      step(r.lift, f === r ? (soft ? 0.4 : 1) : 0, 190, 26); step(r.off, r.out ? 1 : f && !soft && f !== r ? 0.34 : 0, 190, 26)
      if (r.moving) { const k = calm ? 1 : 1 - Math.exp(-dt / 0.11); let d = 0; for (const key of ["v", "lo", "hi", "p"]) { const a = r[key], b = r.data[key]; for (let i = 0; i < a.length; i++) { const q = b[i] - a[i]; a[i] += q * k; d = Math.max(d, Math.abs(q)) } } if (d < 1e-3) r.moving = false; else quiet = false }
    }
    for (const k of ["back", "ahead", "right", "face"]) step(S[k], S.to[k] ?? 0, 110, 21)
    const X = xOf()
    step(S.mist, S.to.mist ?? 0); step(S.z, f ? f.rank : n - 0.4, 90, 19); step(S.sun, f ? 0 : 1); step(S.ox, region ? X.mid(REGIONS.indexOf(region)) : X.ox, 90, 17)
    draw(t)
    if (t - S.born < 1400) quiet = false
    id = quiet ? 0 : requestAnimationFrame(frame)
  }

  function draw(t) {
    const { w, h, c } = S
    if (!w || !c || !S.order.length) return
    const g = canvas.getContext("2d"), X = xOf(), n = S.order.length, m = S.face.x, age = t - S.born, sweep = ease((age - 160) / 1150), edge = X.ox + (w - X.ox + 160) * sweep, grown = (r) => ease((age - 30 - (n - 1 - r.rank) * 17) / 760), top = (r, px) => r.y.x - unitOf(r.rank) * r.amp.x * grown(r) * crestAt(r.v, r.p, X, px, m)
    g.setTransform(S.k, 0, 0, S.k, 0, 0); g.clearRect(0, 0, w, h)
    // Kürenin yeri: iki sırtın arasında yürür; boştayken en arkadaki sırtın ardından doğar
    const z = clamp(S.z.x, 0, n), near = clamp(Math.floor(z), 0, n - 1), a = S.ridges.get(S.order[near]), b = S.ridges.get(S.order[Math.min(n - 1, near + 1)]), r0 = mix(20, 13.5, clamp(z / n, 0, 1)) * (w < 600 ? 0.86 : 1), ox = S.ox.x
    const orb = { x: ox, y: mix(top(a, ox), top(b, ox), clamp(z - near, 0, 1)) - r0 * mix(0.86, 0.62, S.sun.x), r: r0 * mix(1, 1.25, S.sun.x) }, list = [...S.ridges.values()].sort((p, q) => p.y.x - q.y.x)
    sky(g, orb, X, sweep)
    for (const r of list) paint(g, r, X, edge, grown(r))
    // İki yanda sırtlar sise karışır: adlar ve rakamlar orada durur, kahraman rakamın gökyüzü açık kalır
    g.save(); g.globalCompositeOperation = "destination-out"
    for (const [x0, x1] of w < 600 ? [[S.pad.l * mix(0.34, 0.7, m), S.pad.l * mix(1.2, 1.28, m)], [w + 6, w - mix(54, 30, m)]] : [[S.pad.l * mix(0.5, 0.9, m), S.pad.l * mix(1.36, 1.12, m)], [w - S.pad.r * 0.66 - S.right.x, w - S.pad.r * mix(2.3, 1.2, m) - S.right.x]]) { const q = g.createLinearGradient(x0, 0, x1, 0); q.addColorStop(0, "rgba(0,0,0,1)"); q.addColorStop(0.35, "rgba(0,0,0,.82)"); q.addColorStop(1, "rgba(0,0,0,0)"); g.fillStyle = q; if (x0 < x1) g.fillRect(0, 0, x1, h); else g.fillRect(x1, 0, w - x1, h) }
    const hero = g.createRadialGradient(S.pad.l * 0.9, 84, 60, S.pad.l * 0.9, 84, (w < 600 ? 190 : 330) * (1 - 0.26 * m)); hero.addColorStop(0, "rgba(0,0,0,1)"); hero.addColorStop(0.5, "rgba(0,0,0,.8)"); hero.addColorStop(1, "rgba(0,0,0,0)"); g.fillStyle = hero; g.fillRect(0, 0, 640, 420); g.restore()
    // Önündeki sırt küreyi örter
    const veil = S.ridges.get(S.order[Math.ceil(z) - 1])
    g.save()
    if (veil) { g.beginPath(); g.moveTo(ox - 90, 0); for (let k = -90; k <= 90; k += 5) g.lineTo(ox + k, top(veil, ox + k)); g.lineTo(ox + 90, 0); g.closePath(); g.clip() }
    if (S.sun.x < 0.9) { const R = orb.r * mix(4, 2.5, m), q = g.createRadialGradient(orb.x, orb.y, orb.r * 0.5, orb.x, orb.y, R); q.addColorStop(0, alpha(c.hi, mix(0.62, 0.34, m) * (1 - S.sun.x))); q.addColorStop(1, alpha(c.hi, 0)); g.fillStyle = q; g.fillRect(orb.x - R, orb.y - R, R * 2, R * 2) }
    ball(g, orb, c, S.look); g.restore()
    onPlace({ orb, rows: list })
  }
  /** Doğan ışık: kürenin ardından geleceğe yayılır */
  function sky(g, orb, X, sweep) {
    const { w, c, dark, sun } = S, R = Math.max(260, (w - X.ox) * 0.86), k = mix(0.45, 1, sun.x) * sweep * (1 - 0.7 * S.face.x)
    g.save(); g.translate(orb.x + R * 0.16, orb.y); g.scale(1, 0.56)
    const p = g.createRadialGradient(-R * 0.16, 0, 4, 0, 0, R)
    for (const [s, v] of dark ? [[0, 0.62], [0.16, 0.3], [0.45, 0.1], [1, 0]] : [[0, 0.95], [0.16, 0.55], [0.48, 0.2], [1, 0]]) p.addColorStop(s, alpha(c.hi, v * k))
    g.fillStyle = p; g.fillRect(-R * 1.4, -R, R * 2.8, R * 2); g.restore()
  }

  function paint(g, r, X, edge, grow) {
    const { c, dark } = S, m = S.face.x, d = depth(r.rank), lift = r.lift.x, u = unitOf(r.rank) * r.amp.x * grow, base = r.y.x
    const fog = clamp(mix(mix(dark ? 0.16 : 0.02, mix(dark ? 0.8 : 0.86, dark ? 0.42 : 0.38, m), d ** 0.66), 1, r.off.x * 0.82) * (1 - 0.9 * lift), 0, 0.97), y = (v) => base - u * v, x0 = S.pad.l * 0.4, x1 = S.w - S.right.x + 10
    const trace = (p, get, from, to, start) => { let px = from, py = get(from); if (start) p.moveTo(px, py); else p.lineTo(px, py); for (let x = from + GRID; x < to + GRID; x += GRID) { const q = get(x); p.quadraticCurveTo(px, py, (px + x) / 2, (py + q) / 2); px = x; py = q } p.lineTo(px, py); return px }
    const body = new Path2D(), ridge = new Path2D(), top = (px) => y(crestAt(r.v, r.p, X, px, m)); body.moveTo(x0, base + 1); body.lineTo(trace(body, top, x0, x1), base + 1); body.closePath(); trace(ridge, top, x0, x1, true)
    const ink = blend(dark ? "#a9a9bb" : "#0d0d17", c.paper, fog), sunlit = blend(blend(c.light, c.hi, dark ? 0.1 + 0.25 * d : 0.08 + 0.72 * d), c.paper, fog * (dark ? 0.9 : 0.8)), pale = blend(ink, c.paper, 0.55), high = base - Math.max(8, u * mix(1.75, 1.9, m)), s = (px) => clamp(px / S.w, 0, 1)
    const along = (past, next, rest) => { const q = g.createLinearGradient(0, 0, S.w, 0); q.addColorStop(0, past); q.addColorStop(s(X.ox - 74), past); q.addColorStop(s(X.ox - 8), blend(past, next, 0.72)); q.addColorStop(s(Math.min(edge, X.ox + 26)), next); q.addColorStop(s(edge), next); if (edge < S.w) q.addColorStop(s(edge + 120), rest); return q }
    // Kabartmada ışık sol üstten: tepenin sol yamacı aydınlık, sağ yamacı gölgede
    const across = (f, k, side = 0) => { const q = g.createLinearGradient(0, 0, S.w, 0); for (let i = 0; i < Q; i++) { const keep = r.data.off[i] ? 0.9 : fog * k, t = f(toneOf(r.data.tone[i], c, dark)), mid = X.mid(i), put = (at, v) => q.addColorStop(s(mid + X.wide(i) * at), blend(v, c.paper, keep)); put(-0.36, t); if (side) { put(-0.2, blend(t, dark ? "#ffe7bd" : "#ffffff", 0.3 * side)); put(0.02, t); put(0.24, blend(t, dark ? "#000000" : c.core, 0.34 * side)) } put(0.38, t) } return q }
    // Pus: beklenenin üst sınırına kadar; belirsiz ürünün tepesi sisin içinde erir
    const haze = ((1 - fog) * (dark ? 0.16 : 0.2) + S.mist.x * 0.16) * (1 - m), hi = (px) => { const i = X.inv(px) - BACK, e = clamp((i + 1) / 5, 0, 1); return (at(r.hi, clamp(i, 0, AHEAD - 1.01)) - at(r.v, i + BACK)) * e }
    if (haze > 0.01) { g.save(); g.beginPath(); g.rect(X.ox, 0, Math.max(0, edge - X.ox), S.h); g.clip(); g.fillStyle = alpha(c.hi, haze); for (const k of [1.25, 0.85, 0.45]) { const p = new Path2D(); p.moveTo(X.ox, base); p.lineTo(trace(p, (px) => y(at(r.v, X.inv(px)) + Math.max(0, hi(px)) * k), X.ox, x1), base); g.fill(p) } g.restore() }
    const fill = (style, k) => { if (k <= 0) return; g.globalAlpha = k; g.fillStyle = style; g.fill(body); g.globalAlpha = 1 }
    fill(c.paper, 1); fill(along(ink, sunlit, pale), 1); fill(across((x) => x, dark ? 0.7 : 0.9, 1), m)
    const feet = g.createLinearGradient(0, high, 0, base), deep = mix(dark ? 0.55 : 0.1, 0.34, d) * (1 - 0.6 * lift) * (1 - 0.55 * m)
    feet.addColorStop(0, alpha(c.paper, mix(deep, 0, m))); feet.addColorStop(0.5, alpha(c.paper, mix(mix(deep, 1, dark ? 0.62 : 0.5), 0.02, m))); feet.addColorStop(0.82, alpha(c.paper, mix(mix(deep, 1, dark ? 0.86 : 0.82), 0.2, m))); feet.addColorStop(1, alpha(c.paper, 1)); g.fillStyle = feet; g.fill(body)
    if (m > 0.02) pits(g, r, X, y, base, m * (1 - fog))
    g.lineJoin = "round"; g.lineCap = "round"
    if (lift > 0.02 && m < 0.98) beam(g, r, X, edge, y, lift * (1 - m))
    g.lineWidth = mix(mix(1.5, 0.9, d), 2.3, lift)
    // Gece: doğan ışık sırtın kenarında ışır
    if (dark && m < 0.98 && grow > 0.1) { const q = g.createLinearGradient(0, 0, S.w, 0), k = (1 - m) * (1 - fog) * (1 - 0.6 * lift); q.addColorStop(s(X.ox - 30), alpha(c.hi, 0)); q.addColorStop(s(X.ox + 90), alpha(c.hi, 0.5 * k)); q.addColorStop(s(edge), alpha(c.hi, 0.42 * k)); if (edge < S.w) q.addColorStop(s(edge + 60), alpha(c.hi, 0)); g.save(); g.globalCompositeOperation = "lighter"; g.strokeStyle = q; for (const [lw, a] of [[11, 0.2], [5, 0.45]]) { g.lineWidth = lw; g.globalAlpha = a; g.stroke(ridge) } g.restore() }
    if (dark && m > 0.02) { const q = g.createLinearGradient(0, 0, S.w, 0); for (let i = 0; i < Q; i++) for (const e of [-0.3, 0.3]) q.addColorStop(s(X.mid(i) + X.wide(i) * e), alpha(c.hi, clamp(r.data.tone[i] * 2.4, 0, 0.75) * (r.data.off[i] ? 0.1 : 1) * (1 - fog) * m)); g.save(); g.globalCompositeOperation = "lighter"; g.strokeStyle = q; for (const [lw, a] of [[12, 0.22], [5, 0.5]]) { g.lineWidth = lw; g.globalAlpha = a; g.stroke(ridge) } g.restore() }
    if (m < 1) { g.globalAlpha = 1 - m; g.strokeStyle = along(blend(dark ? "#f3f3f7" : c.ink, c.paper, fog * 0.86), blend(dark ? c.hi : c.light, c.paper, fog * 0.78), pale); g.stroke(ridge) }
    if (m > 0) { g.globalAlpha = m; g.strokeStyle = across((x) => blend(x, dark ? "#ffffff" : c.ink, dark ? 0.25 : 0.14), 0.7); g.stroke(ridge) }
    g.globalAlpha = 1
  }
  /** Çukur: düşen bölgede ovanın ağzından içeri gölge dolar; ışık oraya girmez */
  function pits(g, r, X, y, base, k) {
    const { dark, c } = S
    for (let i = 0; i < Q; i++) { const p = r.p[i]; if (p > -0.012 || r.data.off[i]) continue; const a = X.mid(i) - Math.min(X.wide(i), 150) * 0.56, b = 2 * X.mid(i) - a, hole = new Path2D(), lip = y(FLOOR), deep = Math.min(1, -p / 0.24)
      hole.moveTo(a, y(plain(X, a))); for (let px = a; px <= b; px += 4) hole.lineTo(px, y(Math.min(plain(X, px), hills(r.p, X, px)))); for (let px = b; px >= a; px -= 8) hole.lineTo(px, y(plain(X, px))); hole.closePath()
      const q = g.createLinearGradient(0, lip, 0, y(FLOOR + p) + 1); q.addColorStop(0, alpha(dark ? "#000000" : c.ink, 0.12 * k * deep)); q.addColorStop(1, alpha(dark ? "#000000" : c.ink, (dark ? 0.9 : 0.78) * k * deep)); g.fillStyle = q; g.fill(hole) }
  }
  /** Öne çıkan sırtın ışığı: olası yollar, üstünde geçen yılın izi */
  function beam(g, r, X, edge, y, k0) {
    const { c, dark } = S, m = r.data.mean, run = r.data.run, n = Math.min(AHEAD, Math.ceil(S.ahead.x) + 3)
    g.save(); g.beginPath(); g.rect(X.ox, 0, Math.max(0, edge - X.ox), S.h); g.clip(); if (dark) g.globalCompositeOperation = "lighter"
    g.strokeStyle = alpha(c.light, (dark ? 0.2 : 0.24) * k0); g.lineWidth = 0.9; g.beginPath()
    for (let k = 0; k < 64; k++) { const p = run.paths[(k * 5) % run.paths.length]; let px = X.ox, py = y(at(r.v, BACK - 0.5)); g.moveTo(px, py); for (let i = 0; i < n; i++) { const e = Math.min(1, (i + 1) / 5), s = ((p[i - 1] ?? p[i]) + 2 * p[i] + (p[i + 1] ?? p[i])) / 4 / m, x = X.x(BACK + i), q = y(r.v[BACK + i] * (1 - e) + s * e); g.quadraticCurveTo(px, py, (px + x) / 2, (py + q) / 2); px = x; py = q } }
    g.stroke(); g.restore()
    g.save(); g.globalAlpha = k0 * 0.7; g.setLineDash([1.5, 5]); g.strokeStyle = dark ? "#cfcfdb" : c.ink3; g.lineWidth = 1.5; g.beginPath()
    for (let j = Math.max(0, Math.floor(X.inv(S.pad.l))); j < BACK + Math.min(n, 52); j++) g.lineTo(X.x(j), y(r.data.last[j])); g.stroke(); g.restore()
  }
  return { set, size, hit, weekAt, spot, crest, rankAt, wake, worst: (f) => { S.worst = f }, point: (code, region) => { if (S.at.code !== code || S.at.region !== region) { S.at = { code, region }; wake() } }, light: (code, region) => { S.lit = { code, region, t: performance.now() }; wake() }, look: (x, y) => { S.look = { x, y } }, xs: xOf, order: () => S.order, stop: () => { cancelAnimationFrame(id); id = 0 } }
}
