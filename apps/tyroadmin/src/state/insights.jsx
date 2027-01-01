// TYRO'nun önerileri: her biri kayıttan hesaplanır, düğmesi işi yapar ve geri alınır. Metin en çok 12 sözcük.
import { useReducer } from "react"
import { clock, go, toast } from "@tyro/ui"
import { Hint } from "@tyro/ui/look.jsx"
import { app, appAcc, APPS } from "@/data/apps.js"
import { AWAY_DAYS, daysAway, stateOf, userOf, users } from "./people.js"
import { sessions, useOf } from "./sessions.js"
import { freeHand, openErrors } from "./errors.js"
import { crowded } from "./org.js"
import { assign, askAgain, clearSpecial, moveTo, setLevels, setOff, setSetting } from "./actions.js"
import { NOW } from "@/data/clock.js"
import { DAY } from "@tyro/ui/lib/format.js"
import { setting, tips } from "./settings.js"
import { levelOf, lockOf, roleById } from "./access.js"
import { useSel } from "./store.js"
import { toWhom } from "./words.js"

export const IDLE_DAYS = 60
/** Uygulamayı açabilen ama 60 gündür açmayanlar (hiç girmeyenler ayrı öneride): { app, list } en kalabalığı */
export function unused() {
  const all = users().filter((u) => !["pasif", "davet", "uzak"].includes(stateOf(u)))
  return APPS.slice(1).map((a) => ({ app: a.id, list: all.filter((u) => u.levels[a.id] !== "yok" && !lockOf(u.id, a.id) && (NOW - (useOf(u.id, a.id) ?? NOW)) / DAY > IDLE_DAYS) })).sort((a, b) => b.list.length - a.list.length)[0]
}
export const idle = () => users().filter((u) => stateOf(u) === "uzak" && daysAway(u) > AWAY_DAYS)
const hot = () => openErrors().filter((e) => !e.owner).sort((a, b) => b.people.length - a.people.length)
/** Son bir haftanın şüpheli girişi; yeniden giriş istenmişse düşer */
const strange = () => sessions().filter((s) => s.odd && NOW - s.at < 7 * DAY && !(userOf(s.who)?.again > s.at))
/** Rolünün vermediği uygulamayı özel yetkiyle taşıyanlardan, en uzun süredir açmayan */
const loose = () => users().flatMap((u) => u.special.filter((a) => levelOf(u.id, a) !== "yok" && roleById(u.roleId).levels[a] === "yok").map((a) => ({ u, app: a, at: useOf(u.id, a) }))).sort((a, b) => a.at - b.at)[0]

const build = () => {
  if (!tips()) return []
  const out = [], e = hot(), un = unused(), away = idle(), odd = strange(), c = crowded(), sp = loose()
  if (e[0]) { const x = e[0], who = freeHand(); out.push({ id: `hata-${x.id}`, before: () => go("hatalar", { gorunum: "liste" }), at: `row-${x.id}`, text: `"${x.title}" ${x.people.length} kişide, sorumlusu yok.`, action: { label: `${toWhom(userOf(who).first)} ver`, done: `${userOf(who).first} bakıyor`, run: () => assign(x, who) } }) }
  if (un?.list.length > 1) out.push({ id: `bos-${un.app}`, before: () => go("yetkiler", { gorunum: "uygulamalar", app: un.app }), at: "uygulama", text: `${un.list.length} kişi ${IDLE_DAYS} gündür ${appAcc(un.app)} açmadı.`, action: { label: "Erişimi kapat", done: `${un.list.length} kişinin ${app(un.app).short} erişimi kapandı`, run: () => setLevels(un.list.map((u) => ({ id: u.id, app: un.app, to: "yok" })), `${app(un.app).short}: ${un.list.length} kişi kapandı`) } })
  if (odd[0]) { const s = odd[0], u = userOf(s.who); out.push({ id: `giris-${s.id}`, before: () => go("oturumlar", { gorunum: "liste" }), at: `row-${s.id}`, text: s.odd.kind === "saat" ? `${u.name} gece yarısından sonra girdi: ${clock(new Date(s.at))}.` : `${u.name}: ${s.odd.text}.`, action: { label: "Yeniden giriş iste", done: `${u.first} yeniden giriş yapacak`, run: () => askAgain(u.id) } }) }
  if (away.length > 1) out.push({ id: "uzak-4", before: () => go("kullanicilar", { gorunum: "liste", durum: "uzak" }), at: "liste", text: `${away.length} kişi bir aydır hiç girmedi.`, action: { label: "Girişlerini kapat", done: `${away.length} kişinin girişi kapandı`, run: () => setOff(away.map((u) => u.id), true) } })
  if (c) out.push({ id: `kume-${c.boss.id}`, before: () => go("organizasyon", { gorunum: "sema", kim: c.boss.id }), at: `dugum-${c.boss.id}`, text: `${toWhom(c.boss.first)} ${c.n} kişi bağlı; ${c.team.length + 1} kişi aynı işte.`, action: { label: `${toWhom(c.lead.first)} bağla`, done: `${c.team.length} kişi ${toWhom(c.lead.first)} bağlandı`, run: () => moveTo(c.team.map((u) => u.id), c.lead.id) } })
  if (sp) out.push({ id: `ozel-${sp.u.id}`, before: () => go("yetkiler", { gorunum: "roller", rol: sp.u.roleId }), at: `rol-${sp.u.roleId}`, text: `${sp.u.name} ${app(sp.app).short} erişimini rolü dışında taşıyor.`, action: { label: "Rolüne döndür", done: `${sp.u.first} rolüne döndü`, run: () => clearSpecial(sp.u.id) } })
  const night = sessions().filter((s) => s.odd).length
  if (night > 1 && setting("iki") !== "herkes") out.push({ id: "iki-adim", before: () => go("ayarlar", { gorunum: "genel" }), at: "ayar-iki", text: `Bu ay ${night} şüpheli giriş oldu; iki adımlı giriş yalnız yöneticilerde.`, action: { label: "Herkese aç", done: "İki adımlı giriş herkese açık", run: () => setSetting("iki", "herkes") } })
  return out
}
let last = [], sign = ""
/** Kabuğun `tyro` listesi; metin değişmedikçe aynı dizi */
export function useInsights() { const next = useSel(build), s = next.map((x) => x.id + x.text + x.action.label).join(); if (s !== sign) { sign = s; last = next } return last }
const shut = (id) => { try { return JSON.parse(localStorage.getItem("tyro-ipucu") ?? "{}")?.[id] === new Date().toISOString().slice(0, 10) } catch { return false } }
/** Sayfanın önerisi: türlerden ilk uygun olan. useHint("hata", "bos") */
export function useHint(...kinds) {
  const [, again] = useReducer((n) => n + 1, 0), all = useInsights(), x = kinds.map((k) => all.find((h) => h.id.startsWith(`${k}-`) && !shut(h.id))).find(Boolean)
  if (!x) return null
  const { run, done, label } = x.action
  return <div key={x.id} className="ad-ipucu" onClick={again}><Hint of={{ ...x, action: { label, run: () => { const undo = run(); if (undo) toast(done, { undo }) } } }} /></div>
}
