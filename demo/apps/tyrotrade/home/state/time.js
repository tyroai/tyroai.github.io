// Anasayfanın zamanı: bütün anlar "ziyaretçinin duvar saati, UTC olarak" ms. Böylece gün çizgisi her saat diliminde
// Vessel Ops'un günüyle aynı yere düşer.
import { lang, tx } from "./words.js"

export const HOUR = 3600000
export const DAY = 24 * HOUR
const MONTHS = { en: "Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec".split(" "), tr: "Oca Şub Mar Nis May Haz Tem Ağu Eyl Eki Kas Ara".split(" ") }
const DAYS = { en: "Sun Mon Tue Wed Thu Fri Sat".split(" "), tr: "Paz Pzt Sal Çar Per Cum Cmt".split(" ") }

/** "2027-01-06" → ms (o günün başı) */
export const ms = (iso) => (iso ? Date.parse(`${String(iso).slice(0, 10)}T00:00:00Z`) : null)
/** ms → "2027-01-06" */
export const isoOf = (t) => new Date(t).toISOString().slice(0, 10)
/** Date → duvar saati ms */
export const wall = (d = new Date()) => Date.UTC(d.getFullYear(), d.getMonth(), d.getDate(), d.getHours(), d.getMinutes())
export const dayStart = (t) => Math.floor(t / DAY) * DAY
const two = (n) => String(n).padStart(2, "0")
const weekday = (t) => DAYS[lang()][new Date(t).getUTCDay()]
/** Ondalık: 6.5 · 6,5 */
const dec = (n) => tx(String(n).replace(".", ","), String(n))
/** 6 Jan · 6 Oca */
export const fmtDay = (t) => `${new Date(t).getUTCDate()} ${fmtMonth(t)}`
/** Wed 6 Jan · 6 Oca Çar */
export const fmtDayLong = (t) => tx(`${fmtDay(t)} ${weekday(t)}`, `${weekday(t)} ${fmtDay(t)}`)
/** Sat 2 · 2 Cmt */
export const fmtDayShort = (t) => { const d = new Date(t).getUTCDate(); return tx(`${d} ${weekday(t)}`, `${weekday(t)} ${d}`) }
/** 14:00 */
export const fmtClock = (t) => { const d = new Date(t); return `${two(d.getUTCHours())}:${two(d.getUTCMinutes())}` }
/** 6 Jan 14:00 */
export const fmtTime = (t) => `${fmtDay(t)} ${fmtClock(t)}`
export const fmtMonth = (t) => MONTHS[lang()][new Date(t).getUTCMonth()]
/** 41 h · 6.5 days · 41 sa · 6,5 gün */
export const fmtSpan = (span) => { const h = Math.abs(span) / HOUR; return h < 72 ? `${Math.round(h)} ${tx("sa", "h")}` : `${dec(Math.round((h / 24) * 10) / 10)} ${tx("gün", "days")}` }
/** 63600 → 63.6k t · 63,6 bin t */
export const fmtTons = (t) => (t >= 1000 ? `${dec(Math.round(t / 100) / 10)}${tx(" bin", "k")} t` : `${t < 10 ? dec(Math.round(t * 10) / 10) : Math.round(t)} t`)
/** EMERALD SEXTANT → Emerald Sextant */
export const nice = (s) => String(s ?? "").toLowerCase().replace(/(^|[\s.-])\p{L}/gu, (c) => c.toUpperCase()).replace("Sp. Z O.O.", "Sp. z o.o.")
