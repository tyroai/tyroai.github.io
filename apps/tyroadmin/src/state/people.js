// Kişiler: kadro + davet edilenler, yetkileri ve son girişleriyle. Listeler, tablo, ağaç ve kişi sayfası hep buradan okur.
import { firmOf, officeOf, PEOPLE, person } from "@tyro/world"
import { APP_IDS } from "@/data/apps.js"
import { lastSeen } from "@/data/sessions.js"
import { NOW } from "@/data/clock.js"
import { DAY } from "@tyro/ui/lib/format.js"
import { isAdmin, isOff, isSpecial, levelOf, roleById, roleIdOf } from "./access.js"
import { memo, ME_ID } from "./store.js"
import { liveOf } from "./sessions.js"

const roster = PEOPLE.map((p) => ({ id: p.id, name: p.name, first: p.first, title: p.role, dept: p.dept, boss0: p.boss ? person(p.boss).id : null, city: p.city, office: officeOf(p).id, firm: firmOf(p), mail: p.mail, phone: p.phone, since: p.since }))
/** Birimin ekranda yazan adı */
export const deptName = (s, d) => s.names[`d:${d}`] ?? d
export const users = memo((s) => {
  const live = liveOf()
  return [...s.people, ...roster].map((p) => {
    const levels = {}, special = [], off = isOff(p.id, s)
    for (const a of APP_IDS) { levels[a] = levelOf(p.id, a, s); if (!off && isSpecial(p.id, a, s)) special.push(a) }
    const open = APP_IDS.filter((a) => levels[a] !== "yok"), now = live.get(p.id) ?? []
    return { ...p, unit: deptName(s, p.dept), bossId: p.id in s.boss ? s.boss[p.id] : p.boss0, roleId: roleIdOf(p.id, s), role: roleById(roleIdOf(p.id, s)).name, off, admin: isAdmin(p.id, s), levels, special, open, live: now, seen: now.length ? NOW : p.id === ME_ID ? NOW : lastSeen(p.id), again: s.again[p.id] }
  })
})
const index = memo(() => new Map(users().map((u) => [u.id, u])))
export const userOf = (id) => index().get(id)
export const nameOf = (id) => userOf(id)?.name ?? ""
/** Durum: pasif, davetli, içinde, uzun süredir yok, etkin */
export const AWAY_DAYS = 30
export const daysAway = (u) => (u.seen ? Math.floor((NOW - u.seen) / DAY) : null)
export const stateOf = (u) => (u.off ? "pasif" : u.invited ? "davet" : u.live.length ? "icinde" : daysAway(u) > AWAY_DAYS ? "uzak" : "etkin")
export const STATE_NAMES = { icinde: "İçinde", etkin: "Etkin", uzak: "Uzun süredir yok", davet: "Davet edildi", pasif: "Pasif" }
/** Birimler, kadrodaki sırayla: [{ id, name, people }] */
export const units = memo(() => {
  const m = new Map()
  for (const u of users()) { if (!m.has(u.dept)) m.set(u.dept, { id: u.dept, name: u.unit, people: [] }); m.get(u.dept).people.push(u) }
  const order = ["Yönetim", "Satış", "Bayi Ağı", "Finans", "Operasyon", "Pazarlama", "Ürün", "İnsan Kaynakları", "Hukuk", "BT"]
  return [...m.values()].sort((a, b) => (order.indexOf(a.id) + 1 || 99) - (order.indexOf(b.id) + 1 || 99))
})
/** Uygulama → { yok, gorur, duzenler, yonetir } kişi listeleri (pasifler "yok"ta) */
export const holders = memo(() => Object.fromEntries(APP_IDS.map((a) => [a, users().reduce((m, u) => { m[u.levels[a]].push(u); return m }, { yok: [], gorur: [], duzenler: [], yonetir: [] })])))
/** Uygulamayı açabilen kişi sayısı */
export const reach = (app) => users().filter((u) => u.levels[app] !== "yok").length
