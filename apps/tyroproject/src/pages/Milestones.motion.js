// Nehrin hareketi: taşların, pencerenin ve akıntıların yayları. React'e her karede iş çıkarmaz; kare çizimi çağıranda.
import { isCalm } from "@tyro/ui"

const spring = (s, goal, dt, k, c, eps) => { s.v += (k * (goal - s.x) - c * s.v) * dt; s.x += s.v * dt; if (Math.abs(goal - s.x) < eps && Math.abs(s.v) < eps * 6) { s.x = goal; s.v = 0; return false } return true }
/** Hareketli hâl: taşların günü, pencerenin başı ve boyu, akıntı biçimi, dalga halkaları */
export function motion() {
  const m = { pos: new Map(), goal: new Map(), rings: new Map(), a: null, b: null, F: null, from: null, moving: new Set(), reveal: isCalm() ? 1 : 0, t: 0 }
  m.aim = (id, d, first) => { if (!m.pos.has(id)) m.pos.set(id, { x: isCalm() ? d : first ?? d, v: 0 }); const old = m.goal.get(id); m.goal.set(id, d); return old !== undefined && old !== d }
  m.hold = (id, d) => { m.pos.set(id, { x: d, v: 0 }); m.goal.set(id, d) }
  m.window = (a, b, jump) => { if (!m.a || jump || isCalm()) { m.a = { x: a, v: 0 }; m.b = { x: b, v: 0 } } m.a.to = a; m.b.to = b }
  m.shape = (F) => { if (!m.F || isCalm() || m.F.to === F) { m.F ??= { to: F, now: F, q: 1 }; if (isCalm()) m.F = { to: F, now: F, q: 1 }; return } m.F = { from: m.F.now, to: F, now: m.F.now, q: 0 } }
  m.ring = (id) => { if (!isCalm()) m.rings.set(id, 0) }
  /** Bir adım: true dönerse sürüyor */
  m.step = (ms) => {
    const dt = Math.min(0.032, ms / 1000)
    let on = false
    if (m.reveal < 1) { m.t += ms; m.reveal = 1 - (1 - Math.min(1, m.t / 1300)) ** 3; on = true }
    // Taşlar, su yerleştikten sonra ilk sözlerinden bugünkü yerlerine kayar
    m.moving.clear()
    if (m.reveal > 0.72) for (const [id, s] of m.pos) if (spring(s, m.goal.get(id), dt, 90, 17, 0.02)) { on = true; m.moving.add(id) }
    if (spring(m.a, m.a.to, dt, 120, 22, 0.004)) on = true
    if (spring(m.b, m.b.to, dt, 120, 22, 0.004)) on = true
    if (m.F.q < 1) { m.F.q = Math.min(1, m.F.q + ms / 620); m.F.now = m.F.q === 1 ? m.F.to : mix(m.F.from, m.F.to, 1 - (1 - m.F.q) ** 3); on = true }
    for (const [id, q] of m.rings) { const n = q + ms / 900; if (n >= 1) m.rings.delete(id); else m.rings.set(id, n); on = true }
    return on
  }
  return m
}
function mix(A, B, t) {
  const lerp = (a, b) => { const o = new Float32Array(b.length); for (let i = 0; i < b.length; i++) o[i] = a[i] + (b[i] - a[i]) * t; return o }
  const lanes = B.lanes.map((l) => { const o = A.by.get(l.pr); return { pr: l.pr, y: lerp(o.y, l.y), h: lerp(o.h, l.h) } })
  return { lanes, by: new Map(lanes.map((l) => [l.pr, l])), top: lerp(A.top, B.top), bottom: lerp(A.bottom, B.bottom), peak: A.peak + (B.peak - A.peak) * t }
}
