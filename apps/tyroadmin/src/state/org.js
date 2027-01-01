// Organizasyon: kim kime bağlı, şirket → ofis → birim. Bağlılık users()'taki bossId'den, tanımlar kadro + eklenenlerden gelir.
import { COMPANIES, OFFICES } from "@tyro/world"
import { deptRole, roleById } from "./access.js"
import { deptName, userOf, users } from "./people.js"
import { memo, store } from "./store.js"

const tree = memo(() => { const m = new Map(); for (const u of users()) { if (!m.has(u.bossId)) m.set(u.bossId, []); m.get(u.bossId).push(u) } return m })
export const reports = (id) => tree().get(id) ?? []
export const root = () => tree().get(null)?.[0]
const size = memo(() => { const m = new Map(), walk = (id) => { let n = 0; for (const k of reports(id)) n += 1 + walk(k.id); m.set(id, n); return n }; walk(null); return m })
/** Altındaki herkes (kendisi hariç) */
export const teamSize = (id) => size().get(id) ?? 0
/** En üstten kişiye: [kök, …, kişi] */
export const chain = (id) => { const out = []; for (let u = userOf(id); u && out.length < 12; u = userOf(u.bossId)) out.unshift(u); return out }
export const under = (id, top) => chain(id).some((u) => u.id === top)
/** Kişi buraya bağlanabilir mi: kendine ve kendi ekibine bağlanamaz */
export const canMove = (id, to) => id !== to && userOf(id)?.bossId !== to && userOf(id)?.bossId !== null && !under(to, id) && !userOf(to)?.off

/** Şirketler: [{ id, name, city, offices: [{ id, name, city, units: [{ id, name, people, role }], people }], people }] */
export const firms = memo((s) => {
  const label = (k, d) => s.names[k] ?? d, all = users()
  const list = [...COMPANIES.map((c) => ({ id: c.id, name: c.short, city: c.city, sector: c.sector })), ...s.firms]
  const places = [...OFFICES.map((o) => ({ id: o.id, name: o.name, city: o.city, firm: o.company })), ...s.offices]
  return list.map((f) => {
    const staff = all.filter((u) => u.firm === f.id), ids = [...new Set([...places.filter((o) => o.firm === f.id).map((o) => o.id), ...staff.map((u) => u.office)])]
    const offices = ids.map((id) => places.find((o) => o.id === id)).filter(Boolean).map((o) => {
      const here = staff.filter((u) => u.office === o.id), names = [...new Set([...here.map((u) => u.dept), ...s.units.filter((x) => x.firm === f.id && x.office === o.id).map((x) => x.dept)])]
      return { ...o, key: `o:${o.id}`, name: label(`o:${o.id}`, o.name), people: here, units: names.map((d) => ({ id: d, key: `d:${d}`, name: deptName(s, d), people: here.filter((u) => u.dept === d), role: roleById(deptRole(d, s)) })) }
    }).sort((a, b) => b.people.length - a.people.length)
    return { ...f, key: `f:${f.id}`, name: label(`f:${f.id}`, f.name), offices, people: staff }
  }).sort((a, b) => b.people.length - a.people.length)
})
export const officeName = (id) => { const s = store.get(); return s.names[`o:${id}`] ?? OFFICES.find((o) => o.id === id)?.name ?? s.offices.find((o) => o.id === id)?.name ?? "" }
export const firmName = (id) => { const s = store.get(); return s.names[`f:${id}`] ?? COMPANIES.find((c) => c.id === id)?.short ?? s.firms.find((f) => f.id === id)?.name ?? "" }
/** Kalabalık yönetici: en çok doğrudan bağlısı olan ve içinden ayrılabilecek aynı unvanlı küme */
export function crowded(min = 10) {
  const top = users().map((u) => ({ u, kids: reports(u.id) })).sort((a, b) => b.kids.length - a.kids.length)[0]
  if (!top || top.kids.length < min) return null
  const m = new Map()
  for (const k of top.kids) if (!reports(k.id).length) { const g = k.title; m.has(g) ? m.get(g).push(k) : m.set(g, [k]) }
  const group = [...m.values()].sort((a, b) => b.length - a.length)[0]
  if (!group || group.length < 2) return null
  const lead = [...group].sort((a, b) => (a.since ?? "9").localeCompare(b.since ?? "9"))[0]
  return { boss: top.u, n: top.kids.length, lead, team: group.filter((x) => x !== lead) }
}
