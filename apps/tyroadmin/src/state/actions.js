// Panelde yapılan her iş. Hepsi geri alan işlevi döndürür (bildirimdeki "Geri al") ve değişiklik kaydına düşer.
import { toast } from "@tyro/ui"
import { DATASETS, datasetId, switchDataset } from "@tyro/world/datasets.js"
import { ALWAYS, app } from "@/data/apps.js"
import { canTake, deptRole, levelOf, preview, roleById, roleIdOf, roles } from "./access.js"
import { STATES } from "./errors.js"
import { canMove } from "./org.js"
import { deptName, userOf } from "./people.js"
import { requestOf } from "./requests.js"
import { closedOf, domains, paramText, setting, settingName, settingText, tips } from "./settings.js"
import { act, store } from "./store.js"

/** Yapıldı bildirimi: say("Trade kapandı", geriAl) */
export const say = (text, undo) => { if (undo) toast(text, { undo }); return undo }

// ── Yetki ──
const withAccess = (s, rows) => { const access = { ...s.led.access }; for (const r of rows) access[r.id] = { ...access[r.id], [r.app]: r.to }; return { ...s, led: { ...s.led, access } } }
/** moves: [{ id, app, to }]; kilitli hücreler atlanır */
export function setLevels(moves, label) {
  const { rows } = preview(moves)
  if (!rows.length) return null
  const one = rows.length === 1 && rows[0]
  return act(label ?? (one ? `${userOf(one.id).name}, ${app(one.app).name}` : `${rows.length} yetki`), (s) => withAccess(s, rows), rows.length > 12 ? [{ kind: "yetki", app: rows.every((r) => r.app === rows[0].app) ? rows[0].app : undefined, what: `${new Set(rows.map((r) => r.id)).size} kişi`, from: null, to: rows.every((r) => r.to === rows[0].to) ? rows[0].to : null }] : rows.map((r) => ({ kind: "yetki", who: r.id, app: r.app, from: r.from, to: r.to })))
}
export const setLevel = (id, a, to) => setLevels([{ id, app: a, to }])
/** Özel hücreleri şablona döndür */
export const clearSpecial = (id) => { const u = userOf(id), tpl = roleById(u.roleId).levels; return setLevels(u.special.map((a) => ({ id, app: a, to: tpl[a] })), `${u.name} role döndü`) }
export function setRole(all, role) {
  const ids = all.filter((id) => canTake(id, role))
  return ids.length ? act(ids.length > 1 ? `${ids.length} kişiye ${roleById(role).name}` : `${userOf(ids[0]).name} rolü`, (s) => ({ ...s, role: { ...s.role, ...Object.fromEntries(ids.map((id) => [id, role])) } }), ids.map((id) => ({ kind: "rol", who: id, from: roleById(roleIdOf(id)).name, to: roleById(role).name }))) : null
}
export const saveRole = (id, patch) => { const was = roleById(id); return act(`${was.name} rolü`, (s) => ({ ...s, roles: { ...s.roles, [id]: { ...s.roles[id], ...patch } } }), { kind: "rol", what: `${was.name} şablonu`, from: patch.name && patch.name !== was.name ? was.name : null, to: patch.name && patch.name !== was.name ? patch.name : "Düzenlendi" }) }
export function addRole(from) {
  const src = roleById(from), id = `o${Date.now().toString(36)}`, n = roles().length
  const undo = act(`${src.name} kopyası`, (s) => ({ ...s, roles: { ...s.roles, [id]: { id, added: true, name: `${src.name} 2`, about: src.about, levels: { ...src.levels } } } }), { kind: "rol", what: `${src.name} 2`, from: null, to: "Yeni rol" })
  return { id, undo, n }
}
export function approve(id, want) {
  const r = requestOf(id)
  if (!r) return null
  const to = want ?? r.want
  return act(`${userOf(r.who).name}, ${app(r.app).name}`, (s) => { const t = withAccess(s, [{ id: r.who, app: r.app, to }]); return { ...t, done: { ...t.done, [id]: { ok: true, at: Date.now(), level: to } }, led: { ...t.led, requests: t.led.requests.filter((x) => x.id !== id) } } }, { kind: "talep", who: r.who, app: r.app, from: levelOf(r.who, r.app), to })
}
export function reject(id) {
  const r = requestOf(id)
  return r && act(`${userOf(r.who).name} talebi`, (s) => ({ ...s, done: { ...s.done, [id]: { ok: false, at: Date.now() } }, led: { ...s.led, requests: s.led.requests.filter((x) => x.id !== id) } }), { kind: "talep", who: r.who, app: r.app, from: null, to: "Reddedildi" })
}
export const setClosed = (id, note) => id === ALWAYS && note != null ? null : act(note == null ? `${app(id).name} açıldı` : `${app(id).name} bakımda`, (s) => { const closed = { ...s.led.closed }; if (note == null) delete closed[id]; else closed[id] = { note, until: null }; return { ...s, led: { ...s.led, closed } } }, { kind: "bakim", app: id, from: closedOf(id) ? "Bakımda" : "Açık", to: note == null ? "Açık" : "Bakımda" })

// ── Kişi ──
export const setOff = (ids, off) => { const list = ids.filter((id) => userOf(id) && userOf(id).off !== off && id !== "k1"); return list.length ? act(list.length > 1 ? `${list.length} kişi ${off ? "pasif" : "etkin"}` : `${userOf(list[0]).name} ${off ? "pasif" : "etkin"}`, (s) => ({ ...s, off: { ...s.off, ...Object.fromEntries(list.map((id) => [id, off])) } }), list.map((id) => ({ kind: "kisi", who: id, from: off ? "Etkin" : "Pasif", to: off ? "Pasif" : "Etkin" }))) : null }
/** form: { name, mail, title, dept, bossId, roleId } */
export function invite(form) {
  const boss = userOf(form.bossId), id = `y${Date.now().toString(36)}`, name = form.name.trim().replace(/\s+/g, " ")
  const who = { id, name, first: name.split(" ")[0], title: form.title.trim() || "Yeni çalışan", dept: form.dept, boss0: boss.id, city: boss.city, office: boss.office, firm: boss.firm, mail: form.mail.trim(), phone: "", since: new Date().toISOString().slice(0, 7), invited: Date.now() }
  const undo = act(`${name} davet edildi`, (s) => ({ ...s, people: [who, ...s.people], role: { ...s.role, [id]: form.roleId ?? deptRole(form.dept, s) } }), { kind: "kisi", what: name, from: null, to: "Davet edildi" })
  return { id, undo }
}
export const askAgain = (id) => act(`${userOf(id).name} yeniden girecek`, (s) => ({ ...s, again: { ...s.again, [id]: Date.now() } }), { kind: "oturum", who: id, from: null, to: "Yeniden giriş istendi" })
export const endSessions = (list) => { const live = list.filter((x) => x.end === null && !x.here); return live.length ? act(live.length > 1 ? `${live.length} oturum kapandı` : `${userOf(live[0].who).name} oturumu`, (s) => ({ ...s, ended: { ...s.ended, ...Object.fromEntries(live.map((x) => [x.id, Date.now()])) } }), live.map((x) => ({ kind: "oturum", who: x.who, app: x.app, from: "İçinde", to: "Kapatıldı" }))) : null }

// ── Organizasyon ──
export const moveTo = (ids, to) => { const list = ids.filter((id) => canMove(id, to)); return list.length ? act(list.length > 1 ? `${list.length} kişi taşındı` : `${userOf(list[0]).name} taşındı`, (s) => ({ ...s, boss: { ...s.boss, ...Object.fromEntries(list.map((id) => [id, to])) } }), list.map((id) => ({ kind: "baglilik", who: id, from: userOf(userOf(id).bossId)?.name, to: userOf(to).name }))) : null }
export const setDeptRole = (dept, role) => act(`${deptName(store.get(), dept)} varsayılan rolü`, (s) => ({ ...s, deptRole: { ...s.deptRole, [dept]: role } }), { kind: "birim", what: `${deptName(store.get(), dept)} varsayılan rolü`, from: roleById(deptRole(dept)).name, to: roleById(role).name })
export const rename = (key, from, to) => act(`${to}`, (s) => ({ ...s, names: { ...s.names, [key]: to } }), { kind: "birim", what: "Ad", from, to })
const nid = (k) => `${k}${Date.now().toString(36)}`
export const addFirm = (name, city) => { const id = nid("f"); return { id, undo: act(`${name} eklendi`, (s) => ({ ...s, firms: [...s.firms, { id, name, city, sector: "Yeni" }] }), { kind: "birim", what: name, from: null, to: "Yeni şirket" }) } }
export const addOffice = (firm, name, city) => { const id = nid("p"); return { id, undo: act(`${name} eklendi`, (s) => ({ ...s, offices: [...s.offices, { id, name, city, firm }] }), { kind: "birim", what: name, from: null, to: "Yeni ofis" }) } }
export const addUnit = (firm, office, dept) => ({ id: dept, undo: act(`${dept} eklendi`, (s) => ({ ...s, units: [...s.units, { firm, office, dept }] }), { kind: "birim", what: dept, from: null, to: "Yeni birim" }) })

// ── Hata ──
const patchError = (id, patch) => (s) => ({ ...s, errors: { ...s.errors, [id]: { ...s.errors[id], ...patch, at: Date.now() } } })
export const assign = (e, who) => act(`${e.title}`, patchError(e.id, { owner: who, state: e.state === "cozuldu" ? "cozuldu" : who ? "bakiliyor" : "yeni" }), { kind: "hata", what: e.title, app: e.app, from: e.owner ? userOf(e.owner).name : "Sorumlusu yok", to: who ? userOf(who).name : "Sorumlusu yok" })
export const setError = (e, state) => act(`${e.title}`, patchError(e.id, { state }), { kind: "hata", what: e.title, app: e.app, from: STATES[e.state], to: STATES[state] })

// ── Ayar ──
export const setSetting = (id, v) => act(settingName(id), (s) => ({ ...s, set: { ...s.set, [id]: v } }), { kind: "ayar", what: settingName(id), from: settingText(id, setting(id)), to: settingText(id, v) })
export const setDomains = (list) => act("İzinli alan adları", (s) => ({ ...s, set: { ...s.set, alan: list } }), { kind: "ayar", what: "İzinli alan adları", from: domains().join(", "), to: list.join(", ") || "Hiçbiri" })
export const setTips = (on) => act("TYRO önerileri", (s) => ({ ...s, led: { ...s.led, tyro: { ...s.led.tyro, oneri: on } } }), { kind: "ayar", what: "TYRO önerileri", from: tips() ? "Açık" : "Kapalı", to: on ? "Açık" : "Kapalı" })
/** Uygulamaların okuyabilmesi için deftere de `params` olarak yazılır */
export const setParam = (id, p, v) => act(`${app(id).name}: ${p.name}`, (s) => { const params = { ...s.params, [id]: { ...s.params[id], [p.id]: v } }; return { ...s, params, led: { ...s.led, params } } }, { kind: "ayar", what: p.name, app: id, from: paramText(p, p.value), to: paramText(p, v) })
/** Uygulamanın tarayıcıdaki kayıtlarını sil; geri alınca hepsi yerine konur */
export function resetApp(id, keys) {
  const was = keys.map((k) => [k, localStorage.getItem(k)])
  keys.forEach((k) => localStorage.removeItem(k))
  const undo = act(`${app(id).name} başa döndü`, (s) => ({ ...s }), { kind: "ayar", what: `${app(id).name} demo verisi`, from: `${keys.length} kayıt`, to: "Başa döndü" })
  return () => { was.forEach(([k, v]) => v != null && localStorage.setItem(k, v)); return undo() }
}

// ── Veri seti: sayfa o setle yeniden açılır; geri alma bildirimi açılıştan sonra çıkar ──
const SET = "tyroadmin.set", setName = (id) => DATASETS.find((d) => d.id === id)?.label.tr ?? id
export function changeSet(id) {
  const from = datasetId()
  if (id === from) return
  act("Veri seti", (s) => ({ ...s }), { kind: "ayar", what: "Veri seti", from: setName(from), to: setName(id) })
  localStorage.setItem(SET, JSON.stringify({ from, to: id }))
  switchDataset(id)
}
/** Açılışta bir kez: "Veri seti: Tarım" + Geri al */
export function tellSet() {
  let x = null
  try { x = JSON.parse(localStorage.getItem(SET)) } catch { /* bozuk kayıt: sessiz geç */ }
  localStorage.removeItem(SET)
  if (x?.to === datasetId() && x.from !== x.to) toast(`Veri seti: ${setName(x.to)}`, { undo: () => changeSet(x.from) })
}
/** Birkaç uygulama birden: tek bildirim, tek geri alma */
export function resetApps(list) { const backs = list.map((x) => resetApp(x.id, x.keys)); return () => backs.reverse().forEach((f) => f()) }
