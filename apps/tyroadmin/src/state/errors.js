// Hatalar: aynı hata tek satırdır. Kurgusal geçmiş + bu tarayıcıda gerçekten yakalananlar; durum ve sorumlu panelden değişir.
import { hash } from "@tyro/ui/lib/rng.js"
import { CREW, ERRORS } from "@/data/errors.js"
import { dayIndex, DAYS, SPAN } from "@/data/clock.js"
import { app } from "@/data/apps.js"
import { ME_ID, memo } from "./store.js"
import { sessions } from "./sessions.js"

const PAGES = { "": "Açılış", dashboard: "Ana sayfa", myspace: "Ana sayfa" }
const pageOf = (p) => { const s = String(p ?? "").replace(/^\/tyro[a-z]+(?=\/|$)/, "").replace(/^#?\/?/, "").split(/[/?]/)[0]; return PAGES[s] ?? (s ? s[0].toLocaleUpperCase("tr") + s.slice(1) : "Açılış") }
/** Gerçek hata iletisinin günlük dildeki karşılığı */
const say = (t) => (/fetch|network|load failed|ağ/i.test(t) ? "Bilgi yüklenemedi" : /import|module|chunk/i.test(t) ? "Sayfanın bir parçası açılmadı" : /quota|storage/i.test(t) ? "Tarayıcı deposu doldu" : /resizeobserver/i.test(t) ? "Ekran ölçüsü gecikti" : "Beklenmedik bir şey oldu")
function real(rec) {
  const m = new Map()
  for (const e of rec.errors) {
    const k = `b-${hash(`${e.app}:${e.text}`).toString(36)}`
    if (!m.has(k)) m.set(k, { id: k, app: e.app, title: say(e.text), what: `Bu tarayıcıda yakalandı: ${app(e.app).name}, ${pageOf(e.page)} sayfası.`, page: pageOf(e.page), steps: [`${app(e.app).name} açıldı`, `${pageOf(e.page)} sayfasındaydı`, say(e.text)], tech: [e.text, e.where].filter(Boolean).join(" · "), state: "yeni", owner: null, here: true, hits: [] })
    m.get(k).hits.push({ at: e.at, who: ME_ID, device: "dizustu", browser: "Bu tarayıcı" })
  }
  return [...m.values()]
}
const ofErrors = (s) => s.errors
/** { …hata, n, people: [kişi], first, last, days: [30 günlük sayı], state, owner, again } yeniden eskiye */
export const errors = memo((s, rec) => [...real(rec), ...ERRORS].map((e) => {
  const o = s.errors[e.id] ?? {}, hits = e.hits, last = hits[0].at, days = Array(SPAN).fill(0)
  for (const h of hits) { const i = dayIndex(h.at); if (i >= 0 && i < SPAN) days[i]++ }
  const again = o.state === "cozuldu" && last > o.at
  return { ...e, ...o, state: again ? "yeni" : o.state ?? e.state, again, n: hits.length, people: [...new Set(hits.map((h) => h.who))], first: hits[hits.length - 1].at, last, days }
}).sort((a, b) => b.last - a.last), ofErrors)
export const errorOf = (id) => errors().find((e) => e.id === id)
export const openErrors = memo(() => errors().filter((e) => e.state !== "cozuldu"), ofErrors)
/** Gün gün: [{ d, n, apps: { uygulama: n }, list: [hata] }] */
export const errorDays = memo(() => DAYS.map((d, i) => { const list = errors().filter((e) => e.days[i]), apps = {}; for (const e of list) apps[e.app] = (apps[e.app] ?? 0) + e.days[i]; return { d, n: list.reduce((a, e) => a + e.days[i], 0), apps, list } }), ofErrors)
/** Uygulama başına: { n, open, rate: yüz oturumda kaç, days } */
export const errorApps = memo(() => {
  const count = {}
  for (const s of sessions()) count[s.app] = (count[s.app] ?? 0) + 1
  const m = {}
  for (const e of errors()) { const x = (m[e.app] ??= { app: e.app, n: 0, open: 0, list: [], days: Array(SPAN).fill(0) }); x.n += e.n; x.open += e.state !== "cozuldu"; x.list.push(e); e.days.forEach((v, i) => { x.days[i] += v }) }
  for (const x of Object.values(m)) x.rate = (x.n / (count[x.app] || 1)) * 100
  return Object.values(m).sort((a, b) => b.n - a.n)
}, ofErrors)
export const errorsOf = (who) => errors().filter((e) => e.people.includes(who))
/** En az işi olan sorumlu adayı; birim yöneticisi en sona kalır. skip: aynı listede sıradaki kişi */
export const freeHand = (skip = 0) => { const load = new Map(CREW.map((id) => [id, 0])); for (const e of openErrors()) if (load.has(e.owner)) load.set(e.owner, load.get(e.owner) + 1); return [...load].sort((a, b) => (a[0] === CREW[0]) - (b[0] === CREW[0]) || a[1] - b[1])[skip][0] }
export { CREW }
export { STATES } from "@/data/errors.js"
