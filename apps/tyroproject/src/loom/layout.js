// Satırların dizilişi: kim kimin altında, her satır ne kadar yer kaplıyor.
import { AREAS, MEMBER, NEAR, PROJECT, TEAM, now } from "../state/index.js"

/** Sahipsiz ipliklerin satırı: kadronun bir altı */
export const OPEN = TEAM.length
export const ROWS = TEAM.length + 1
export const rowOf = (p) => (p ? MEMBER.get(p).i : OPEN)
export const personOf = (row) => TEAM[row]?.id ?? null

const sizeOf = (t) => 0.54 + 0.46 * (t.base / 100)
const peakOf = (D, p) => Math.max(0, ...D.bulgesOf(p).filter((b) => b.w1 >= 0).map((b) => b.peak))
/** Kişinin önündeki işin çoğu hangi projede */
function mainProject(D, p) {
  const h = new Map()
  for (const x of D.segsOf(p)) { const v = D.hours(x, 0) * (x.w < NEAR ? 1 : 0.4); if (v > 0) h.set(x.pr, (h.get(x.pr) ?? 0) + v) }
  return [...h].sort((a, b) => b[1] - a[1])[0]?.[0] ?? null
}

/** Birlikte çalışanlar yan yana: ortak işi çok olanların arası kısalır, iplikler uzağa atlamaz */
function neighbours(D, list) {
  const near = (x) => x.w < 30 && x.w + x.n > -14, mine = list.map((t) => D.segsOf(t.id).filter(near)), n = list.length, A = mine.map(() => new Float32Array(n))
  for (let i = 0; i < n; i++) for (let j = 0; j < i; j++) { let v = 0; for (const a of mine[i]) for (const b of mine[j]) if (a.pr === b.pr) v += Math.max(0, Math.min(a.w + a.n, b.w + b.n) - Math.max(a.w, b.w) + 1); A[i][j] = A[j][i] = v }
  const at = list.map((_, i) => i), cost = () => { let z = 0; for (let a = 0; a < n; a++) for (let b = 0; b < a; b++) z += A[at[a]][at[b]] * (a - b); return z }
  let best = cost()
  for (let pass = 0, moved = true; moved && pass < 12; pass++) {
    moved = false
    for (let a = 0; a < n; a++) for (let b = 0; b < n; b++) { if (a === b) continue; const [x] = at.splice(a, 1); at.splice(b, 0, x); const c = cost(); if (c < best - 0.01) { best = c; moved = true } else { at.splice(b, 1); at.splice(a, 0, x) } }
  }
  // Yoğun uç üstte dursun
  const load = (k) => D.occupancy(0, NEAR - 1, k.map((i) => list[i].id)), h = n >> 1
  if (load(at.slice(0, h)) < load(at.slice(h))) at.reverse()
  return at.map((i) => list[i])
}
/**
 * by: kisi (birlikte çalışanlar yan yana) · proje (konusuna göre) · bolum
 * tight: yalnız sıkışanlar ve onlara el verebilecekler
 * → { rows: [{ row, size, gap }], groups: [{ id, label, color, row }] }
 */
export function arrange({ by, tight }, D = now()) {
  const heat = new Map(TEAM.map((t) => [t.id, peakOf(D, t.id)])), load = new Map(TEAM.map((t) => [t.id, D.occupancy(0, NEAR - 1, [t.id])]))
  const calm = (a, b) => heat.get(b.id) - heat.get(a.id) || load.get(b.id) - load.get(a.id)
  const open = D.openSegs().some((x) => x.w + x.n > 0)
  if (tight) {
    const help = new Map(), hot = TEAM.filter((t) => heat.get(t.id)).sort(calm)
    for (const x of D.bulges()) for (const s of x.segs) { const q = D.whoIsFree({ skill: s.skill, a: Math.max(0, x.w0), b: x.w1, min: s.pct, except: [x.p, ...hot.map((t) => t.id)] })[0]; if (q && !help.has(x.p) && ![...help.values()].includes(q.p)) help.set(x.p, q.p) }
    return { rows: hot.flatMap((t, i) => [{ row: t.i, size: 1, gap: 0.5 }, ...(help.has(t.id) ? [{ row: MEMBER.get(help.get(t.id)).i, size: 0.8, gap: 0, aid: true }] : [])]), groups: [] }
  }
  const last = open ? [{ row: OPEN, size: 1.1, gap: 0.55 }] : []
  if (by === "kisi") return { rows: [...neighbours(D, [...TEAM].sort(calm)).map((t) => ({ row: t.i, size: sizeOf(t), gap: 0 })), ...last], groups: [] }
  // Proje: asıl işinin konusuna göre öbek (renk de konudur), öbekte aynı projedekiler yan yana
  const main = new Map(TEAM.map((t) => [t.id, by === "proje" ? mainProject(D, t.id) : null])), key = by === "bolum" ? (t) => t.unit : (t) => PROJECT.get(main.get(t.id))?.area ?? null
  const order = by === "bolum" ? ["BT", "Ürün", "İş birimleri"] : [...AREAS.map((a) => a.id), null], area = new Map(AREAS.map((a) => [a.id, a]))
  const turn = (t) => PROJECT.get(main.get(t.id))?.i ?? 99, rows = [], groups = []
  for (const g of order) {
    const list = TEAM.filter((t) => key(t) === g).sort((a, b) => turn(a) - turn(b) || calm(a, b))
    if (!list.length) continue
    groups.push({ id: String(g), label: by === "bolum" ? g : (area.get(g)?.name ?? "Boşta"), color: area.has(g) ? `var(${area.get(g).color})` : null, row: list[0].i })
    list.forEach((t, i) => rows.push({ row: t.i, size: sizeOf(t), gap: i ? 0 : 0.82 }))
  }
  return { rows: [...rows, ...last], groups }
}
/** Sıralı yerleri en az `gap` arayla, olabildiğince az oynatarak dizer: dar satırlarda adlar üst üste binmez */
export function spread(ys, gap) {
  const heaps = [], out = []
  ys.forEach((y, i) => { let b = { z: y - i * gap, n: 1 }; while (heaps.length && heaps.at(-1).z / heaps.at(-1).n > b.z / b.n) { const a = heaps.pop(); b = { z: a.z + b.z, n: a.n + b.n } } heaps.push(b) })
  for (const b of heaps) for (let k = 0; k < b.n; k++) out.push(b.z / b.n + out.length * gap)
  return out
}
/** Dizilişi yüksekliğe yay → { unit, y: Map(satır → merkez), height } */
export function place(rows, { top, bottom, min, max }) {
  const total = rows.reduce((s, r) => s + r.size + r.gap, 0) || 1, unit = Math.min(max, Math.max(min, (bottom - top) / total)), height = total * unit
  let c = top + Math.max(0, Math.min((bottom - top - height) / 2, 40))
  const y = new Map()
  for (const r of rows) { c += r.gap * unit; y.set(r.row, c + (r.size * unit) / 2); c += r.size * unit }
  return { unit, y, height, top, bottom }
}
