// Kurgusal oturum geçmişi: son 30 gün, sabit tohum, bugüne göre kayar. Kişi yalnız yetkisi olan uygulamaya girer.
// Oturum: { id, who, app, at, end (içindeyse null), device, browser, city, office } (yeniden eskiye)
import { DAY } from "@tyro/ui/lib/format.js"
import { rng } from "@tyro/ui/lib/rng.js"
import { officeOf, PEOPLE } from "@tyro/world"
import { datasetId } from "@tyro/world/datasets.js"
import { access0, opens0 } from "./access0.js"
import { DAYS, HOUR, hourOf, MIN, NOW, SPAN, TODAY, workday } from "./clock.js"

export const DEVICES = { dizustu: "Dizüstü", telefon: "Telefon", tablet: "Tablet" }
/** 30 gündür hiç girmeyenler: [kişi, kaç gün önce girdi] */
const AWAY = [["k42", 41], ["k68", 63], ["k61", 34], ["k52", 52]]
/** Yetkisi var ama uzun süredir açmıyor: uygulama → [kişi, gün] */
const UNUSED = { trade: [["k46", 72], ["k48", 66], ["k62", 88]], stock: [["k16", 64], ["k69", 77]], franchise: [["k34", 91]], ticket: [["k2", 70]] }
/** Alışılmadık girişler: [kişi, uygulama, kaç gün önce, saat, dakika, şehir, cihaz] */
const ODD = [["k47", "sign", 1, 3.2, 14, null, "telefon"], ["k31", "stock", 3, 14.4, 22, "Van", "dizustu"], ["k5", "forecast", 5, 10.15, 31, null, "dizustu"], ["k5", "tyro", 5, 10.85, 9, "Erzurum", "telefon"], ["k18", "trade", 9, 2.6, 18, null, "telefon"]]
/** Uygulamaların çekim gücü ve olağan süresi (dakika) */
const PULL = { tyro: [7.5, 84], forecast: [3.6, 58], stock: [3.4, 52], project: [5, 66], franchise: [4.4, 62], ticket: [2.8, 26], sign: [1.7, 18], trade: [5.4, 74] }
const KEEN = { gorur: 0.5, duzenler: 1, yonetir: 1.35 }

const gone = new Map(AWAY), idle = new Map(Object.entries(UNUSED).flatMap(([app, xs]) => xs.map(([who, n]) => [`${who}:${app}`, n])))
const r = rng(`admin:oturum:${datasetId()}`)
const habits = new Map(PEOPLE.map((p) => {
  const apps = opens0(p.id).filter((a) => !idle.has(`${p.id}:${a}`))
  return [p.id, {
    apps: apps.map((a) => [a, PULL[a][0] * KEEN[access0.get(p.id)[a]] * r.between(0.6, 1.5)]),
    start: r.between(7.8, 9.9), stay: r.between(0.78, 0.97), many: r.between(1.6, 4.2), far: r.between(0.04, 0.3),
    desk: r.weighted([["Chrome", 6], ["Edge", 3], ["Safari", 2], ["Firefox", 0.6]]), phone: r.weighted([["Safari", 5], ["Chrome", 4]]),
    // Ayda iki gün başka ofiste
    trip: p.dept === "Satış" || p.dept === "Bayi Ağı" || p.dept === "Operasyon" ? [r.int(4, SPAN - 5), r.pick(["Ankara", "İzmir", "Bursa", "Adana", "Gaziantep", "Antalya", "Samsun", "Kayseri"].filter((c) => c !== p.city))] : null,
  }]
}))

const out = []
const place = (p, h, day) => {
  if (h.trip && (day === h.trip[0] || day === h.trip[0] + 1)) return { city: h.trip[1], office: null }
  return { city: p.city, office: r.chance(h.far) ? null : officeOf(p).id }
}
const gear = (h, hour) => { const late = hour > 18.5 || hour < 7.5, device = r.weighted([["dizustu", late ? 3 : 8], ["telefon", late ? 5 : 1.6], ["tablet", 0.6]]); return { device, browser: device === "dizustu" ? h.desk : h.phone } }
const add = (who, app, at, mins, rest) => { const end = at + mins * MIN; out.push({ who, app, at: Math.round(at), end: end > NOW ? null : Math.round(end), ...rest }) }

DAYS.forEach((d, i) => {
  const work = workday(d), now = i === SPAN - 1 ? hourOf(NOW) : 24
  for (const p of PEOPLE) {
    const h = habits.get(p.id)
    if (!h.apps.length || gone.has(p.id) || (p.id === "k1" && i === SPAN - 1) || !r.chance(work ? h.stay : i === SPAN - 1 ? 0.5 : 0.13)) continue
    const where = place(p, h, i), n = Math.max(1, Math.round(work ? r.gauss(h.many, 1) : r.between(1, 2))), pool = [...h.apps]
    for (let k = 0; k < n && pool.length; k++) {
      const app = r.weighted(pool); pool.splice(pool.findIndex((x) => x[0] === app), 1)
      // İlk giriş sabah, sonrakiler sabahın ve öğleden sonranın ortasında toplanır; öğle arası seyrek
      let t = k === 0 ? h.start + r.gauss(0, 0.45) : r.chance(0.07) ? r.between(18, 21) : r.chance(0.42) ? r.gauss(10.4, 0.8) : r.gauss(14.7, 1.1)
      if (t > 12 && t < 13.2 && r.chance(0.7)) t += 1.2
      const mins = Math.min(210, PULL[app][1] * Math.exp(r.gauss(0, 0.55)))
      if (t < now - 0.02) add(p.id, app, d.getTime() + Math.max(7, t) * HOUR, Math.max(2, mins), { ...where, ...gear(h, t) })
    }
  }
})

// Şu an içinde olanlar: saat kaç olursa olsun panoda yüz var. Mesai dışında daha az.
const live = () => out.filter((s) => s.end === null)
const want = workday(TODAY) && hourOf(NOW) > 8.5 && hourOf(NOW) < 18 ? 24 : 16
const TURN = ["tyro", "trade", "project", "forecast", "tyro", "stock", "franchise", "ticket", "tyro", "project", "sign", "trade", "franchise", "tyro", "stock", "forecast"]
for (let k = 0, guard = 0; live().length < want && guard < 400; guard++) {
  const app = TURN[k % TURN.length], busy = new Set(live().map((s) => s.who)), free = PEOPLE.filter((p) => p.id !== "k1" && !gone.has(p.id) && !busy.has(p.id) && habits.get(p.id).apps.some((x) => x[0] === app))
  k++
  if (!free.length) continue
  const p = r.pick(free), h = habits.get(p.id), ago = Math.min(r.between(4, 150), Math.max(3, (NOW - TODAY) / MIN - 2))
  out.push({ who: p.id, app, at: Math.round(NOW - ago * MIN), end: null, ...place(p, h, SPAN - 1), ...gear(h, hourOf(NOW)) })
}
for (const [who, app, ago, hour, mins, city, device] of ODD) {
  const p = PEOPLE.find((x) => x.id === who), h = habits.get(who), day = DAYS[SPAN - 1 - ago].getTime()
  // Aynı gün başka yerde görünmesin diye o saatlerdeki olağan oturumlar kalkar
  for (let i = out.length - 1; i >= 0; i--) if (out[i].who === who && !out[i].odd && Math.abs(out[i].at - (day + hour * HOUR)) < 4 * HOUR) out.splice(i, 1)
  out.push({ who, app, at: day + hour * HOUR, end: day + hour * HOUR + mins * MIN, city: city ?? p.city, office: null, device, browser: device === "dizustu" ? h.desk : h.phone, odd: true })
}
out.sort((a, b) => b.at - a.at)
out.forEach((s, i) => { s.id = `s${out.length - i}`; delete s.odd })

export const SESSIONS = out
/** `kişi` ve `kişi:uygulama` → en son ne zaman (30 günden eskiyse tohumdan) */
const last = new Map()
for (const s of out) { if (!last.has(s.who)) last.set(s.who, s.at); const k = `${s.who}:${s.app}`; if (!last.has(k)) last.set(k, s.at) }
for (const [who, n] of AWAY) last.set(who, TODAY - n * DAY + 11 * HOUR)
for (const p of PEOPLE) for (const a of opens0(p.id)) { const k = `${p.id}:${a}`; if (!last.has(k)) { const n = idle.get(k) ?? r.int(SPAN + 1, 58), at = TODAY - n * DAY + 11 * HOUR; last.set(k, gone.has(p.id) ? Math.min(at, last.get(p.id)) : at) } }
if (!last.has("k57")) last.set("k57", TODAY - 46 * DAY + 10 * HOUR)
export const lastSeen = (who) => last.get(who) ?? null
export const lastUse = (who, app) => last.get(`${who}:${app}`) ?? null
