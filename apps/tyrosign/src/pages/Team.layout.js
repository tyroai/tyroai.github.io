// Duvarın kurulumu: 72 yaka kartı raylara asılır. Kart boyu duvara göre seçilir, hepsi tek bakışta durur; okunmayacak kadar küçülecekse kart rahat boyda kalır, duvar uzar.
import { COMPANIES } from "@tyro/world"
import { brand } from "../state/index.js"

export const RATIO = 86 / 54
/** Kartın taşıdığı ışık (0..1): güncel tam yanar, değişen yarım, geride kalan söner */
export const level = (p) => (p.status === "guncel" ? 1 : !p.seal ? 0 : p.missing.length ? 0.34 : p.behind > 1 ? 0 : p.behind ? 0.14 : 0.42)
export const why = (p) => p.reasons.filter((r) => r.id !== "koyu" && r.id !== "afis").map((r) => r.label).join(", ") || "Güncel"
/** Mühür basılabilir: güncel değil ve zorunlu alanı tam */
export const canSeal = (p) => p.status !== "guncel" && !p.missing.length

const tr = (a, b) => a.localeCompare(b, "tr")
export const ORDERS = [{ id: "sirket", label: "Şirket" }, { id: "birim", label: "Birim" }, { id: "muhur", label: "Sürüm" }]
/** [{ id, label, company?, people }] */
export function group(people, by) {
  const out = new Map(), put = (k, label, p, extra) => { if (!out.has(k)) out.set(k, { id: k, label, people: [], ...extra }); out.get(k).people.push(p) }
  if (by === "muhur") {
    const no = brand().no, list = [...people].sort((a, b) => (b.seal?.brandNo ?? 0) - (a.seal?.brandNo ?? 0) || level(b) - level(a) || ((b.seal?.at ?? "") > (a.seal?.at ?? "") ? 1 : -1))
    for (const p of list) p.seal ? put(p.seal.brandNo, p.seal.brandNo === no ? `Sürüm ${no}` : String(p.seal.brandNo), p) : put(0, "Yayında değil", p)
    return [...out.values()]
  }
  if (by === "birim") { for (const p of people) put(p.dept, p.dept, p); return [...out.values()].sort((a, b) => b.people.length - a.people.length || tr(a.label, b.label)) }
  for (const p of people) put(p.companyId, p.companyName, p, { company: p.companyId })
  const at = (id) => COMPANIES.findIndex((c) => c.id === id)
  return [...out.values()].sort((a, b) => b.people.length - a.people.length || at(a.id) - at(b.id))
}

/** Verilen kart eninde rayları doldur */
function flow(groups, w, cw, top, text) {
  const ch = cw * RATIO, strap = Math.max(15, cw * 0.32), slot = cw * 1.15 + 3, gap = Math.max(23, cw * 0.4), rowH = strap + ch + Math.max(10, cw * 0.19) + (text ? 13 : 5)
  const rows = [[]], pegs = []
  let x = gap
  for (const g of groups) {
    if (rows[rows.length - 1].length) x += gap
    if (x + cw > w) { rows.push([]); x = gap }
    pegs.push({ ...g, n: g.people.length, row: rows.length - 1, x })
    for (const p of g.people) { if (x + cw > w) { rows.push([]); x = gap } rows[rows.length - 1].push({ id: p.id, x }); x += slot }
  }
  return { cw, ch, strap, rowH, gap, slot, rows, pegs, height: rows.length * rowH, top }
}
/** → { cw, ch, strap, rails:[y], at: Map(kimlik → {x,y}), pegs, height } · y kartın üst kenarı · min: tek ekran için inilen en küçük kart, ease: yine sığmazsa kayan duvarın kartı */
export function hang(groups, { w, h, top, pad, min = 44, max = 124, ease = min, text }) {
  const inner = w - 2 * pad, lead = text ? 15 : 7
  let lay = null
  for (let cw = max; cw >= min; cw -= 1) { lay = flow(groups, inner, cw, top, text); if (lay.height + lead <= h) break }
  if (lay.height + lead > h && ease > lay.cw) lay = flow(groups, inner, ease, top, text)
  // Son ray boş kalmasın: aynı ray sayısında kartları raylara eşit dağıt
  for (let q = inner - 8, n = lay.rows.length; n > 1 && q > inner * 0.5; q -= 8) { const t = flow(groups, q, lay.cw, top, text); if (t.rows.length > n) break; lay = t }
  const last = lay.rows.length - 1, one = last === 0
  // Dolu raylar iki yana yaslanır; tek ray ortalanır
  const shift = lay.rows.map((r, i) => { const end = r[r.length - 1].x + lay.cw, free = inner - end; return one ? { a: Math.max(0, free / 2), k: 0 } : { a: 0, k: r.length > 1 ? Math.min(free / (r.length - 1), lay.cw * (i < last ? 0.6 : 0.36)) : 0 } })
  const at = new Map(), sag = Math.max(0, Math.min(46, (h - lay.height - lead) / (lay.rows.length + 1)))
  const rails = lay.rows.map((_, i) => top + sag * (i + (one ? 1 : 0.4)) + i * lay.rowH + lead)
  lay.rows.forEach((r, i) => r.forEach((s, k) => at.set(s.id, { x: pad + s.x + shift[i].a + shift[i].k * k, y: rails[i] + lay.strap })))
  const pegs = lay.pegs.map((g) => ({ ...g, x: at.get(g.people[0].id).x, y: rails[g.row] }))
  return { cw: lay.cw, ch: lay.ch, strap: lay.strap, rails, at, pegs, height: rails[last] + lay.rowH - top }
}
/** Kimse yokken: boş raylar */
export const bareWall = (top, h, phone) => { const rails = [top + 7, top + (phone ? 390 : Math.max(300, h - top - 120))]; return { cw: 60, ch: 95, strap: 20, rails, at: new Map(), pegs: [], height: rails[rails.length - 1] + 110 - top } }
/** Ok tuşu: o yöndeki en yakın kart */
export function step(at, id, key) {
  const c = at.get(id), v = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[key]
  if (!c || !v) return null
  let best = null, score = Infinity
  for (const [k, p] of at) { const dx = p.x - c.x, dy = p.y - c.y, along = dx * v[0] + dy * v[1], off = Math.abs(dx * v[1]) + Math.abs(dy * v[0]); if (along < 4) continue; const s = along + off * 3; if (s < score) { score = s; best = k } }
  return best
}
