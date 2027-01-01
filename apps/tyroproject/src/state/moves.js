// Planın saf dönüşümleri: durum → yeni durum. Hepsi değiştirmez, kopyalar; önizleme ve "ya olursa" bunlarla kurulur.
import { MEMBER, BONDS } from "./build.js"
import { LAST, TODAY_D, toWorkday, weekOfD } from "./calendar.js"
import { clamp } from "@tyro/ui"

const endOf = (x) => x.w + x.n - 1
const same = (a, b) => a.pr === b.pr && a.p === b.p && a.k === b.k && a.skill === b.skill && a.pct === b.pct && a.rate === b.rate
/** Uç uca gelen aynı iplikleri birleştirir */
function tidy(segs) {
  const out = []
  for (const x of segs) {
    if (x.n <= 0 || x.pct <= 0) continue
    const i = out.findIndex((y) => same(x, y) && (endOf(y) + 1 === x.w || endOf(x) + 1 === y.w))
    if (i < 0) out.push(x)
    else out[i] = { ...out[i], w: Math.min(out[i].w, x.w), n: out[i].n + x.n }
  }
  return out
}
let serial = 0
const fresh = (s, id) => { const root = id.split("~")[0]; let k; do k = `${root}~${(++serial).toString(36)}`; while (s.segs.some((x) => x.id === k)); return k }

/** Parçanın taşınabilecek kısmı: geçmiş dokunmuştur, oynamaz. → [ilk, son] ya da null */
export function movable(seg, part) {
  const a = Math.max(seg.w, 0, part?.[0] ?? -99), b = Math.min(endOf(seg), part?.[1] ?? 99)
  return a <= b ? [a, b] : null
}
/**
 * İplik taşı. to: kişi id (yoksa aynı kişi, null: açık iplik) · by: hafta kaydırma · part: [ilk hafta, son hafta] · pct: yalnız bu kadarını taşı
 */
export function moveSeg(s, id, { to, by = 0, part, pct } = {}) {
  const seg = s.segs.find((x) => x.id === id), range = seg && movable(seg, part)
  if (!range) return s
  const [a, b] = range, share = Math.min(pct ?? seg.pct, seg.pct), p = to === undefined ? seg.p : to
  const shift = clamp(by, -a, LAST - b)
  if (p === seg.p && !shift) return s
  const moved = { ...seg, id: a === seg.w && b === endOf(seg) && share === seg.pct ? seg.id : fresh(s, id), p, w: a + shift, n: b - a + 1, pct: share }
  const rest = []
  if (moved.id !== seg.id) {
    if (a > seg.w) rest.push({ ...seg, n: a - seg.w })
    if (share < seg.pct) rest.push({ ...seg, id: rest.length ? fresh(s, id) : seg.id, w: a, n: b - a + 1, pct: seg.pct - share })
    if (b < endOf(seg)) rest.push({ ...seg, id: rest.length ? fresh(s, id) : seg.id, w: b + 1, n: endOf(seg) - b })
  }
  return { ...s, segs: tidy(s.segs.flatMap((x) => (x.id === id ? [...rest, moved] : [x]))) }
}
/** İpliğin yüzdesini değiştir (geçmiş kısmı olduğu gibi kalır) */
export function setPct(s, id, pct) {
  const seg = s.segs.find((x) => x.id === id), r = seg && movable(seg)
  if (!r || pct === seg.pct) return s
  const [a] = r, ahead = { ...seg, id: a > seg.w ? fresh(s, id) : seg.id, w: a, n: endOf(seg) - a + 1, pct: clamp(Math.round(pct), 0, 100) }
  return { ...s, segs: tidy(s.segs.flatMap((x) => (x.id === id ? [...(a > seg.w ? [{ ...seg, n: a - seg.w }] : []), ahead] : [x]))) }
}
/** Yeni iplik: { pr, k, p, skill, w, n, pct } */
export const addSeg = (s, seg) => ({ ...s, segs: tidy([...s.segs, { ...seg, id: fresh(s, `${seg.pr}.y`) }]) })
export const dropSeg = (s, id) => ({ ...s, segs: s.segs.filter((x) => x.id !== id) })

export const addLeave = (s, p, d0, d1, kind = "Yıllık izin") => { let n = s.leaves.length, id; do id = `izin${n++}`; while (s.leaves.some((l) => l.id === id)); return { ...s, leaves: [...s.leaves, { id, p, d0: Math.min(d0, d1), d1: Math.max(d0, d1), kind }] } }
/** Görev: ekle, değiştir (ad, kişi, gün, adım), sil */
export const addTask = (s, t) => { let n = 1, id; do id = `${t.pr}:y${n++}`; while (s.tasks.some((x) => x.id === id)); return { ...s, tasks: [...s.tasks, { k: 2, ...t, id, d: toWorkday(t.d) }], done: { ...s.done, [id]: false } } }
export function editTasks(s, ids, { step, by, ...patch }) {
  const set = new Set(ids), done = { ...s.done }, steps = { ...s.step }
  if (step) for (const id of ids) { done[id] = step === "bitti"; steps[id] = step === "bitti" ? undefined : step }
  // Tarihi değişen açık görev açık kalır: bitti sayılması son güne bakmasın
  const tasks = s.tasks.map((t) => { if (!set.has(t.id)) return t; const d = by ? Math.max(t.d, TODAY_D) + by : patch.d; return { ...t, ...patch, d: d == null ? t.d : toWorkday(d) } })
  return { ...s, tasks, done, step: steps }
}
export const dropTasks = (s, ids) => ({ ...s, tasks: s.tasks.filter((t) => !ids.includes(t.id)) })
/** Projenin bugünden sonraki görevleri, koşula uyanlar kayar */
const slideTasks = (s, pr, days, ok = () => true) => s.tasks.map((t) => (t.pr === pr && t.d >= TODAY_D && ok(t) ? { ...t, d: toWorkday(Math.max(TODAY_D, t.d + days)) } : t))

export const dropLeave = (s, id) => ({ ...s, leaves: s.leaves.filter((l) => l.id !== id) })

/** Yeni söz ize yazılır; aynı gün içindeki denemeler tek karardır, eski tarihe dönülürse iz kalmaz */
const slip = (x, d, why) => { const base = x.trail.length > 1 && x.trail.at(-1).at === TODAY_D ? x.trail.slice(0, -1) : x.trail; return { ...x, d, trail: base.at(-1).d === d ? base : [...base, { d, at: TODAY_D, why }] } }
/** Gelecekteki bütün iplikleri ve taşlarıyla projeyi kaydır */
export function shiftProject(s, pr, by, why = "Proje kaydırıldı") {
  if (!by) return s
  const first = Math.min(...s.segs.filter((x) => x.pr === pr && endOf(x) >= 0).map((x) => Math.max(x.w, 0)))
  const step = Math.max(by, -first)
  return {
    ...s,
    segs: tidy(s.segs.flatMap((x) => {
      if (x.pr !== pr || endOf(x) < 0) return [x]
      return x.w >= 0 ? [{ ...x, w: x.w + step }] : [{ ...x, n: -x.w }, { ...x, id: fresh(s, x.id), w: step, n: endOf(x) + 1 }]
    })),
    stones: s.stones.map((t) => (t.pr === pr && t.d >= 0 ? slip(t, toWorkday(t.d + step * 7), why) : t)),
    tasks: slideTasks(s, pr, step * 7),
    slide: { ...s.slide, [pr]: (s.slide[pr] ?? 0) + step },
  }
}
/**
 * Taşı yeni güne koy. Aşamanın kalan işi yeni süreye yayılır (yüzde değişir), sonraki aşamalar aynı kadar kayar,
 * başka projedeki bağlı taşlar yalnız ara yetmiyorsa itilir.
 * → { state, moved: [{ id, from, to }] } (moved[0] taşın kendisi)
 */
export function moveStone(s, id, d, why = "Tarih değişti") {
  const moved = [], seen = new Set()
  const go = (st, sid, to) => {
    const t = st.stones.find((x) => x.id === sid)
    if (!t || t.d < 0 || seen.has(sid)) return st
    const day = toWorkday(Math.max(1, to)), by = weekOfD(day) - weekOfD(t.d)
    if (day === t.d) return st
    seen.add(sid); moved.push({ id: sid, from: t.d, to: day })
    const later = st.stones.filter((x) => x.pr === t.pr && x.k > t.k && x.d >= 0)
    let next = {
      ...st,
      segs: !by ? st.segs : tidy(st.segs.flatMap((x) => {
        if (x.pr !== t.pr || x.k < t.k || endOf(x) < 0) return [x]
        const a = Math.max(x.w, 0), n = endOf(x) - a + 1
        if (x.k > t.k) return x.w >= 0 ? [{ ...x, w: Math.max(0, x.w + by) }] : [x]
        // Aynı iş, yeni süre: kısalırsa yoğunlaşır; uzarsa gevşer ama kişi eski hızıyla (rate) çalışabilir, kalan pay olur
        const m = Math.max(1, n + by), y = { ...x, id: a > x.w ? fresh(st, x.id) : x.id, w: a, n: m, pct: Math.max(5, Math.round((x.pct * n) / m)), rate: by > 0 ? (x.rate ?? x.pct) : undefined }
        return a > x.w ? [{ ...x, n: a - x.w }, y] : [y]
      })),
      stones: st.stones.map((x) => (x.id === sid ? slip(x, day, why) : x)),
    }
    for (const x of later) if (!seen.has(x.id)) { const n = toWorkday(x.d + day - t.d); seen.add(x.id); moved.push({ id: x.id, from: x.d, to: n }); next = { ...next, stones: next.stones.map((y) => (y.id === x.id ? slip(y, n, why) : y)) } }
    for (const m of [...moved]) for (const b of BONDS) if (b.from === m.id && !seen.has(b.to)) {
      const y = next.stones.find((x) => x.id === b.to)
      if (y.d >= 0 && y.d - m.to < b.lag && m.to > m.from) next = go(next, b.to, m.to + b.lag)
    }
    return next
  }
  const next = go(s, id, d)
  return { state: moved.reduce((z, m) => { const t = s.stones.find((x) => x.id === m.id); return { ...z, tasks: slideTasks(z, t.pr, m.to - m.from, (x) => x.k === t.k) } }, next), moved }
}
export const personBase = (p) => MEMBER.get(p)?.base ?? 100
