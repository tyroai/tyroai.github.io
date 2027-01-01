// Oturumlar: kurgusal geçmiş + bu tarayıcının gerçek kaydı. Kapatılan oturum kapanır, şüpheli girişin nedeni kuraldan yazılır.
import { PEOPLE, OFFICES, officeOf } from "@tyro/world"
import { clock, DAY } from "@tyro/ui/lib/format.js"
import { lastUse, SESSIONS } from "@/data/sessions.js"
import { dayIndex, DAYS, HOUR, hourOf, NOW, SPAN, TODAY, workday } from "@/data/clock.js"
import { ME_ID, memo } from "./store.js"

const home = new Map(PEOPLE.map((p) => [p.id, p]))
const TOWNS = new Set(OFFICES.map((o) => o.city))
/** Kişinin olağan saatleri: oturum başlangıçlarının orta kısmı */
const hours = new Map()
for (const s of SESSIONS) { if (!hours.has(s.who)) hours.set(s.who, []); hours.get(s.who).push(hourOf(s.at)) }
for (const [k, v] of hours) { v.sort((a, b) => a - b); hours.set(k, [Math.floor(v[Math.floor(v.length * 0.1)]), Math.ceil(v[Math.min(v.length - 1, Math.floor(v.length * 0.9))])]) }

/** ŞÜPHELİ GİRİŞ KURALI: aynı kişi üç saat içinde iki şehirde · ofisi olmayan, yaşamadığı şehirden · gece 00 ile 05.30 arası */
function oddOf(s, before) {
  const p = home.get(s.who)
  if (before && before.city !== s.city && s.at - before.at < 3 * HOUR && p && (!TOWNS.has(s.city) || !TOWNS.has(before.city))) return { kind: "yer", text: `${Math.round((s.at - before.at) / 60000)} dakika arayla iki şehir: ${before.city}, ${s.city}` }
  if (p && s.city !== p.city && !TOWNS.has(s.city)) return { kind: "yer", text: `İlk kez ${s.city} üzerinden; hep ${p.city} ile girerdi` }
  const h = hourOf(s.at)
  if (h < 5.5) { const [a, b] = hours.get(s.who) ?? [8, 18]; return { kind: "saat", text: `Gece ${clock(new Date(s.at))}; her zamanki saati ${String(a).padStart(2, "0")} ile ${String(b).padStart(2, "0")} arası` } }
  return null
}
const odds = new Map()
{ const last = new Map(); for (let i = SESSIONS.length - 1; i >= 0; i--) { const s = SESSIONS[i], o = oddOf(s, last.get(s.who)); if (o) odds.set(s.id, o); last.set(s.who, s) } }

const browserNow = () => { const u = typeof navigator === "undefined" ? "" : navigator.userAgent; return /Edg\//.test(u) ? "Edge" : /Firefox\//.test(u) ? "Firefox" : /Chrome\//.test(u) ? "Chrome" : /Safari\//.test(u) ? "Safari" : "Tarayıcı" }
const screen = (w) => (w < 600 ? "telefon" : w < 1025 ? "tablet" : "dizustu")
/** Aynı uygulamanın beş dakikadan kısa arayla süren sekmeleri tek oturumdur */
const joined = (list) => {
  const out = [], open = new Map()
  for (const s of [...list].sort((a, b) => a.start - b.start)) {
    const o = open.get(s.app)
    if (o && s.start - o.last < 300000) o.last = Math.max(o.last, s.last)
    else { const n = { ...s }; open.set(s.app, n); out.push(n) }
  }
  return out
}
/** Bu tarayıcının kaydı, kişinin kendi oturumu olarak */
const mine = (rec) => joined(rec.sessions).map((s) => ({ id: `b-${s.id}`, who: ME_ID, app: s.app, at: s.start, end: Date.now() - s.last < 70000 ? null : Math.max(s.last, s.start + 1000), device: screen(s.w), browser: browserNow(), city: home.get(ME_ID).city, office: officeOf(home.get(ME_ID)).id, here: true }))

const ofEnds = (s) => s.ended
/** Bütün oturumlar, yeniden eskiye */
export const sessions = memo((s, rec) => [...mine(rec), ...SESSIONS.map((x) => { const end = s.ended[x.id], odd = odds.get(x.id); return end || odd ? { ...x, odd, end: end && x.end === null ? end : x.end, closed: !!end } : x })].sort((a, b) => b.at - a.at), ofEnds)
export const sessionOf = (id) => sessions().find((s) => s.id === id)
const byWho = memo(() => { const m = new Map(); for (const s of sessions()) { if (!m.has(s.who)) m.set(s.who, []); m.get(s.who).push(s) } return m }, ofEnds)
export const sessionsOf = (who) => byWho().get(who) ?? []
/** Şu an içinde olanlar: kişi → oturumlar */
export const liveOf = memo(() => { const m = new Map(); for (const s of sessions()) if (s.end === null) { if (!m.has(s.who)) m.set(s.who, []); m.get(s.who).push(s) } return m }, ofEnds)
export const liveIn = (app) => sessions().filter((s) => s.end === null && s.app === app)
export const minutes = (s) => Math.max(1, Math.round(((s.end ?? Date.now()) - s.at) / 60000))
export const useOf = (who, app) => sessionsOf(who).find((s) => s.app === app)?.at ?? lastUse(who, app)

/** Gün gün: [{ d, n, who: Set, apps: { uygulama: n }, workday }] */
export const daily = memo(() => {
  const out = DAYS.map((d) => ({ d, n: 0, who: new Set(), apps: {}, mins: 0, workday: workday(d) }))
  for (const s of sessions()) { const x = out[dayIndex(s.at)]; if (!x) continue; x.n++; x.who.add(s.who); x.apps[s.app] = (x.apps[s.app] ?? 0) + 1; x.mins += minutes(s) }
  return out
}, ofEnds)
/** Bugün ve olağan iş günü: { people, n, usual: { people, n } } */
export const todaySum = memo(() => { const d = daily(), t = d[SPAN - 1], w = d.slice(0, -1).filter((x) => x.workday), mid = (f) => Math.round(w.reduce((a, x) => a + f(x), 0) / (w.length || 1)); return { people: t.who.size, n: t.n, usual: { people: mid((x) => x.who.size), n: mid((x) => x.n) } } }, ofEnds)
export const SLOTS = 48
/** Aynı anda içeride olan kişi, yarım saatlik: { bugün: [], olağan: [] } */
export const flows = memo(() => {
  const out = {}, get = (a) => (out[a] ??= { now: Array(SLOTS).fill(0), usual: Array(SLOTS).fill(0) }), works = DAYS.slice(0, -1).filter(workday).length || 1
  for (const s of sessions()) {
    const i = dayIndex(s.at); if (i < 0 || i >= SPAN) continue
    const t0 = DAYS[i].getTime(), a = Math.floor((s.at - t0) / (HOUR / 2)), b = Math.min(SLOTS - 1, Math.floor(((s.end ?? NOW) - t0) / (HOUR / 2))), f = get(s.app)
    for (let k = a; k <= b; k++) { if (i === SPAN - 1) f.now[k]++; else if (workday(DAYS[i])) f.usual[k] += 1 / works }
  }
  return out
}, ofEnds)
/** Gün × saat: [pazartesi…pazar][0…23] → { n, list }; süzgeçten geçen oturumlar verilir */
export function punch(list) {
  const g = Array.from({ length: 7 }, () => Array.from({ length: 24 }, () => []))
  for (const s of list) { const d = new Date(s.at); g[(d.getDay() + 6) % 7][d.getHours()].push(s) }
  return g
}
export const isToday = (t) => t >= TODAY.getTime() && t < TODAY.getTime() + DAY
