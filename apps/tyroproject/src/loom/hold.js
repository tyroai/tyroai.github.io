// İpliği tutmak: parçayı kumaştan ayırır, imlecin altında taşır, her durakta planı yeniden dokutur.
import { LAST, SKILLS, TEAM, actions, at, derive, movable, now, plan } from "../state/index.js"
import { clamp } from "@tyro/ui"
import { OPEN, personOf, rowOf } from "./layout.js"
import { yOf } from "./yarn.js"

/** Parçayı kendi başına ayırır; öteki parçalar yerinde kalır */
function cut(s, seg, [a, b]) {
  const id = `${seg.id.split("~")[0]}~elde`, x = { ...seg, id, w: a, n: b - a + 1 }, rest = []
  if (a > seg.w) rest.push({ ...seg, n: a - seg.w })
  if (b < seg.w + seg.n - 1) rest.push({ ...seg, id: a > seg.w ? `${seg.id}~son` : seg.id, w: b + 1, n: seg.w + seg.n - 1 - b })
  return { id, base: s, state: (p, w) => ({ ...s, segs: s.segs.flatMap((q) => (q.id === seg.id ? [...rest, { ...x, p, w }] : [q])) }) }
}
/** Kabarmanın içinden tutunca yalnız kabaran haftalar gelir; whole: hepsi */
export function grabPart(D, seg, w, whole) {
  const r = movable(seg)
  if (!r) return null
  const b = !whole && seg.p && D.bulgesOf(seg.p).find((x) => w >= x.w0 && w <= x.w1 && x.w1 >= 0)
  return b ? movable(seg, [b.w0, b.w1]) : r
}
const peak = (D, p, a, b) => { const f = D.fill(p); let v = 0; for (let w = a; w <= b; w++) v = Math.max(v, f[at(w)]); return v }

export class Hold {
  constructor(eng, seg, part, x, y, onTell) {
    const s = plan.get()
    Object.assign(this, { eng, seg, part, onTell, D0: now(), piece: cut(s, seg, part), grabW: eng.weekf(x), row: rowOf(seg.p), dw: 0, x, y, y0: y, rest: eng.body.Ut.slice(), n: part[1] - part[0] + 1 })
    const live = eng.body.strands.find((q) => q.id === seg.id)
    this.ys = Array.from({ length: this.n }, (_, j) => (live ? yOf(eng, live, part[0] + j - seg.w) : y)); this.vs = this.ys.map(() => 0); this.dy = this.ys[clamp(Math.floor(this.grabW) - part[0], 0, this.n - 1)] - y
    this.place()
  }
  get w() { return this.part[0] + this.dw }
  get to() { return personOf(this.row) }
  /** İmleç oynadı; satır ya da hafta değiştiyse kumaş yeniden dokunur */
  move(x, y) {
    this.x = x; this.y = y
    const f = this.eng.weekf(x) - this.grabW, dw = Math.abs(f) < 0.7 ? 0 : clamp(Math.round(f), -this.part[0], LAST - this.part[1]), row = this.eng.rowAt(y + this.dy * Math.max(0, 1 - Math.abs(y - this.y0) / 36), // kalkarken ipliğin kendi satırı, sonra imlecin tam altı
       Math.floor(this.eng.weekf(x)), this.rest) ?? this.row
    if (dw !== this.dw || row !== this.row) { this.dw = dw; this.row = row; this.place() }
    this.eng.run()
  }
  /** Klavye: satır ya da hafta adımı */
  step(dr, dw) {
    const o = this.eng.body.order, i = clamp(o.indexOf(this.row) + dr, 0, o.length - 1)
    this.row = o[i]; this.dw = clamp(this.dw + dw, -this.part[0], LAST - this.part[1]); this.keys = true
    this.eng.reveals(this.row, this.w, this.w + this.n); this.place()
  }
  place() {
    const { eng, seg, n, w, to, D0 } = this, D = derive(this.piece.state(to, w)), b = w + n - 1
    if (this.free?.w !== w) this.free = { w, rows: D0.whoIsFree({ skill: seg.skill, a: w, b, min: seg.pct * 0.98, except: [seg.p] }).filter((q) => q.min >= seg.pct * 0.98).map((q) => rowOf(q.p)) }
    this.mark = { id: this.piece.id, pr: seg.pr, pct: seg.pct, n, w, row: this.row, wx: this.mark?.wx ?? w, ys: this.ys, free: this.free.rows }
    eng.set({ held: this.mark, hover: null, cursor: null })
    eng.weave(D, { held: this.piece.id })
    this.onTell({
      D,
      to, w, dw: this.dw, seg, still: this.still, n, open: this.row === OPEN, level: to ? (TEAM[this.row].skills[seg.skill] ?? 0) : null, skill: SKILLS[seg.skill],
      was: to ? peak(D0, to, w, b) : 0, v: to ? peak(D, to, w, b) : 0, src: seg.p && seg.p !== to ? { p: seg.p, was: peak(D0, seg.p, ...this.part), v: peak(D, seg.p, ...this.part) } : null,
    })
  }
  get still() { return this.dw === 0 && this.to === this.seg.p }
  /** Her kare: iplik imleci yay gibi izler, uçları geriden gelir */
  tick(ms) {
    const { eng, ys, vs, mark } = this, dt = ms / 1000, px = eng.px, fx = this.keys ? this.w : this.part[0] + eng.weekf(this.x) - this.grabW, g = clamp(Math.floor(this.grabW) - this.part[0], 0, this.n - 1)
    const ty = this.keys ? eng.yc(this.row, at(this.w)) - 11 : this.y + this.dy - 5
    let busy = Math.abs(fx - mark.wx) * px > 0.3
    mark.wx += (fx - mark.wx) * (1 - Math.exp(-dt * 26))
    for (let q = 0; q < 4; q++) for (let j = 0; j < ys.length; j++) { const far = Math.abs(j - g); vs[j] += ((ty + far * far * 0.12 - ys[j]) * (720 / (1 + far * 0.42)) - 27 * vs[j]) * (dt / 4); ys[j] += vs[j] * (dt / 4); if (Math.abs(vs[j]) > 2) busy = true }
    const edge = this.keys ? 0 : this.x > eng.w - 44 ? 1 : this.x < eng.box.left + 26 ? -1 : 0
    if (edge) { const t = eng.cam.gt; eng.pan(t + edge * dt * 9); if (eng.cam.gt !== t) { this.move(this.x, this.y); busy = true } }
    return busy
  }
  /** Bırak: aynı yerse iplik geri düşer. → geri alma işlevi ya da null */
  drop() {
    const from = { ys: [...this.ys], wx: this.mark.wx, id: null }, { seg, part } = this
    this.eng.set({ held: null })
    if (this.still) { this.cancel(from); return null }
    this.eng.landing = { ...from, pr: seg.pr, k: seg.k, skill: seg.skill, row: this.row, w: this.w, n: this.n }
    return actions.move(seg.id, { to: this.to, by: this.dw, part })
  }
  cancel(from = { ys: [...this.ys], wx: this.mark.wx }) {
    const { seg, part, eng } = this
    eng.set({ held: null })
    eng.weave(now(), { from: { ...from, pr: seg.pr, k: seg.k, skill: seg.skill, row: rowOf(seg.p), w: part[0], n: this.n } })
  }
}
