// YETKİ KURALI, tek yer: kişinin düzeyi = elle verilen (defter) > geçmişten gelen özel > rolünün şablonu. Girişi kapalı kişi hiçbir yeri açamaz.
// Şablondan farklı olan hücre "özel"dir. Kendi yönetici yetkin ve ana uygulama kapanmaz.
import { PEOPLE } from "@tyro/world"
import { ALWAYS, APP_IDS } from "@/data/apps.js"
import { roleOf0, SPECIAL0 } from "@/data/access0.js"
import { DEPT_ROLE, OFF, ROLES } from "@/data/roles.js"
import { ME_ID, memo, onSettle, store } from "./store.js"

const base = new Map(PEOPLE.map((p) => [p.id, roleOf0(p)]))
/** Rol şablonları: panelde düzenlenen ve eklenenlerle */
export const roles = memo((s) => [...ROLES, ...Object.values(s.roles).filter((r) => r.added)].map((r) => ({ ...r, ...s.roles[r.id] })))
export const roleById = (id) => roles().find((r) => r.id === id) ?? roles().find((r) => r.id === "misafir")
const templates = (s) => { const m = new Map(ROLES.map((r) => [r.id, r.levels])); for (const [id, r] of Object.entries(s.roles)) if (r.levels) m.set(id, r.levels); return m }

export const deptRole = (dept, s = store.get()) => s.deptRole[dept] ?? DEPT_ROLE[dept] ?? "misafir"
export const roleIdOf = (id, s = store.get()) => s.role[id] ?? base.get(id) ?? "misafir"
export const isOff = (id, s = store.get()) => s.off[id] ?? OFF.includes(id)
/** Şablonun verdiği düzey */
export const given = (id, app, s = store.get()) => (templates(s).get(roleIdOf(id, s)) ?? {})[app] ?? "yok"
/** Elle verilen düzey (yoksa undefined) */
const own = (id, app, s) => (s.auto[id]?.[app] ? undefined : s.led.access[id]?.[app]) ?? SPECIAL0[id]?.[app]
export function levelOf(id, app, s = store.get()) {
  if (isOff(id, s)) return "yok"
  const v = own(id, app, s) ?? given(id, app, s)
  return app === ALWAYS && v === "yok" ? "gorur" : v
}
export const isSpecial = (id, app, s = store.get()) => { const v = own(id, app, s); return v !== undefined && v !== given(id, app, s) }
/** Hücre kilitliyse nedeni, değilse null */
export const lockOf = (id, app, s = store.get()) => (app === ALWAYS && id === ME_ID ? "Kendi yönetici yetkini kapatamazsın" : isOff(id, s) ? "Girişi kapalı, önce etkinleştir" : null)
/** Hücrede seçilebilir düzeyler: ana uygulama kimseye kapanmaz */
export const canGive = (app, lv) => !(app === ALWAYS && lv === "yok")
/** Panelin kendisi: rolü izin verenler */
export const isAdmin = (id, s = store.get()) => !isOff(id, s) && !!(s.roles[roleIdOf(id, s)]?.panel ?? ROLES.find((r) => r.id === roleIdOf(id, s))?.panel)

// Ömer'in kapısını defter açıp kapatır: şablondan gelen "yok" da oraya yazılır, şablon geri verince silinir
onSettle((s) => {
  const mine = { ...(s.led.access[ME_ID] ?? {}) }, auto = { ...(s.auto[ME_ID] ?? {}) }
  let changed = false
  for (const app of APP_IDS) {
    if (app === ALWAYS) continue
    if (auto[app] && mine[app] !== "yok") { delete auto[app]; changed = true }
    const v = levelOf(ME_ID, app, { ...s, auto: { ...s.auto, [ME_ID]: auto } })
    if (v === "yok" && mine[app] !== "yok") { mine[app] = "yok"; auto[app] = true; changed = true }
    else if (v !== "yok" && auto[app]) { delete mine[app]; delete auto[app]; changed = true }
  }
  return changed ? { ...s, auto: { ...s.auto, [ME_ID]: auto }, led: { ...s.led, access: { ...s.led.access, [ME_ID]: mine } } } : s
})

/** Kendine yönetici olmayan bir rol verilemez */
export const canTake = (id, role) => id !== ME_ID || !!roleById(role)?.panel

/** Toplu değişikliğin ön izlemesi. moves: [{ id, app, to }] → { rows: [{ id, app, from, to }], people: [id], locked: n } yalnız gerçekten değişenler */
export function preview(moves, s = store.get()) {
  const rows = [], people = new Set()
  let locked = 0
  for (const m of moves) {
    const from = levelOf(m.id, m.app, s)
    if (from === m.to) continue
    if (lockOf(m.id, m.app, s) || !canGive(m.app, m.to)) { locked++; continue }
    rows.push({ ...m, from }); people.add(m.id)
  }
  return { rows, people: [...people], locked }
}
/** Rol verilince kimde ne değişir; elle verilmiş hücreler durur */
export function previewRole(all, role, s = store.get()) {
  const ids = all.filter((id) => canTake(id, role))
  const after = { ...s, role: { ...s.role, ...Object.fromEntries(ids.map((id) => [id, role])) } }
  return { ...compare(ids, s, after), self: ids.length < all.length }
}
/** Şablon düzenlenince kimde ne değişir */
export function previewTemplate(role, levels, s = store.get()) {
  const after = { ...s, roles: { ...s.roles, [role]: { ...s.roles[role], levels } } }
  return compare([...base.keys(), ...s.people.map((p) => p.id)].filter((id) => roleIdOf(id, s) === role), s, after)
}
function compare(ids, a, b) {
  const rows = [], people = new Set(), kept = new Set()
  for (const id of ids) for (const app of APP_IDS) {
    const from = levelOf(id, app, a), to = levelOf(id, app, b)
    if (from !== to) { rows.push({ id, app, from, to }); people.add(id) } else if (isSpecial(id, app, b)) kept.add(id)
  }
  return { rows, people: [...people], kept: [...kept], locked: 0 }
}
