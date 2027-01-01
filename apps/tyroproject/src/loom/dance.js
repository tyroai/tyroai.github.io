// Dengele'nin anı: küre mekik olur. Tek tek kabarmalara gider, ipliği alır, götürür; kumaş her seferinde biraz daha düzelir.
import { NOW, at, balance, derive } from "../state/index.js"
import { rowOf } from "./layout.js"
import { xShift, yOf } from "./yarn.js"

const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2)

const ease2 = (t) => 1 - (1 - t) ** 2

/** Önizleme: her taşımanın çıkacağı ve konacağı yer. final: biten planın dokuması (Body) */
export const ghostsOf = (moves, final) => moves.map((m) => {
  const w0 = m.part[0], n = m.part[1] - w0 + 1, w1 = w0 + m.by, row1 = rowOf(m.to), s = final.strands.find((x) => x.row === row1 && x.pr === m.pr && x.k === m.k && x.skill === m.skill && x.w <= w1 && x.w + x.n >= w1 + n)
  return { pr: m.pr, k: m.k, skill: m.skill, pct: m.pct, row0: rowOf(m.from), row1, w0, w1, n, off: Array.from({ length: n }, (_, j) => s?.goal[w1 + j - s.w] ?? 0) }
})

/**
 * dance(motor, hesap, { from: önceki durum, only, onStep(ara plan), onEnd }) → { tick(ms), skip() }
 * Ara duraklar balance({ max }) ile yeniden kurulur: her adımda bir taşıma daha.
 */
export function dance(e, b, { from, only, onStep, onEnd }) {
  const n = b.moves.length, pace = n > 5 ? 5 / n : 1, states = b.moves.map((_, i) => (i === n - 1 ? b.state : balance(from, { only, max: i + 1 }).state))
  const home = () => ({ x: Math.max(e.box.left, e.x(NOW)), y: e.box.top - 30 }), o = { ...home() }, trail = []
  let wk = 0, i = 0, stage = "go", t = 0, a = { ...o }, over = false
  const spot = (m, j = 0.5) => { const g = Math.floor((m.part[0] + m.part[1]) / 2); return { x: e.x(m.part[0] + (m.part[1] - m.part[0] + 1) * j), y: e.yc(rowOf(m.from), at(g)) - 8 } }
  const next = (s) => { stage = s; t = 0; a = { x: o.x, y: o.y } }
  const finish = () => { if (over) return; over = true; e.set({ orb: null, trail: [], hover: null, beat: null }); onEnd() }
  e.set({ preview: null, hover: { pr: b.moves[0].pr } })
  return {
    tick(ms) {
      if (over) return false
      const m = b.moves[i]
      if (stage === "go") {
        t += ms / (460 * pace)
        const q = spot(m), k = ease(Math.min(1, t)), bow = Math.sin(Math.PI * k) * Math.min(46, Math.hypot(q.x - a.x, q.y - a.y) * 0.22)
        o.x = a.x + (q.x - a.x) * k + bow * 0.4; o.y = a.y + (q.y - a.y) * k - bow
        if (t >= 1) { e.weave(derive(states[i])); const f = e.body.strands.find((s) => s.fly); if (f) f.fly.dur = 720 * pace; next("carry") }
      } else if (stage === "carry") {
        t += ms / (720 * pace)
        const s = e.body.strands.find((q) => q.fly && q.pr === m.pr)
        if (s) { const j = s.n >> 1; o.x += (e.x(s.w + s.n / 2) + xShift(e, s) - o.x) * 0.35; o.y += (yOf(e, s, j) - 9 - o.y) * 0.5 }
        if (t >= 1.04) { onStep(derive(states[i])); i++; if (i < n) { e.set({ hover: { pr: b.moves[i].pr } }); next("rest") } else { e.set({ hover: null }); next("home") } }
      } else if (stage === "beat") {
        // Kabarma kalmadı: tarak vurur, ışık bugünden geleceğe yürür, teller geçtiği yerde titrer
        t += ms / 1150
        const q = home(), w = NOW + (e.cam.t0 + e.cam.span - NOW) * ease2(Math.min(1, t))
        o.x = q.x; o.y = q.y
        while (wk < w && wk < 39) { const f = 46 * (1 - t * 0.7); e.body.order.forEach((r, k) => e.body.pluck(r, wk, k % 2 ? f : -f)); wk += 2 }
        e.mark.beat = { x: e.x(w), v: Math.min(1, t * 6) * (1 - t * t) }
        if (t >= 1) { finish(); return true }
      } else if (stage === "rest") { t += ms / (190 * pace); if (t >= 1) next("go") } else {
        t += ms / 760
        const q = home(), k = ease(Math.min(1, t)), bow = Math.sin(Math.PI * k) * 40
        o.x = a.x + (q.x - a.x) * k; o.y = a.y + (q.y - a.y) * k - bow
        if (t >= 1) { if (b.left.length) { finish(); return true } next("beat"); wk = 0 }
      }
      trail.push([o.x, o.y]); if (trail.length > 26) trail.shift()
      e.mark.orb = o; e.mark.trail = trail
      return true
    },
    skip() { if (over) return; e.weave(derive(b.state)); finish() },
  }
}
