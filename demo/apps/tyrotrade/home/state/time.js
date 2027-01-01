// Anasayfanın zamanı: bütün anlar "ziyaretçinin duvar saati, UTC olarak" ms. Böylece gün çizgisi her saat diliminde
// Vessel Ops'un günüyle aynı yere düşer.
export const HOUR = 3600000
export const DAY = 24 * HOUR
const MONTHS = "Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec".split(" ")
const DAYS = "Sun Mon Tue Wed Thu Fri Sat".split(" ")

/** "2027-01-06" → ms (o günün başı) */
export const ms = (iso) => (iso ? Date.parse(`${String(iso).slice(0, 10)}T00:00:00Z`) : null)
/** ms → "2027-01-06" */
export const isoOf = (t) => new Date(t).toISOString().slice(0, 10)
/** Date → duvar saati ms */
export const wall = (d = new Date()) => Date.UTC(d.getFullYear(), d.getMonth(), d.getDate(), d.getHours(), d.getMinutes())
export const dayStart = (t) => Math.floor(t / DAY) * DAY
const two = (n) => String(n).padStart(2, "0")
/** 6 Jan */
export const fmtDay = (t) => { const d = new Date(t); return `${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]}` }
/** Wed 6 Jan */
export const fmtDayLong = (t) => `${DAYS[new Date(t).getUTCDay()]} ${fmtDay(t)}`
/** 6 Jan 14:00 */
export const fmtTime = (t) => { const d = new Date(t); return `${fmtDay(t)} ${two(d.getUTCHours())}:${two(d.getUTCMinutes())}` }
export const fmtMonth = (t) => MONTHS[new Date(t).getUTCMonth()]
/** 41 h · 6.5 days */
export const fmtSpan = (span) => { const h = Math.abs(span) / HOUR; return h < 72 ? `${Math.round(h)} h` : `${Math.round((h / 24) * 10) / 10} days` }
/** 63600 → 63.6k t */
export const fmtTons = (t) => (t >= 1000 ? `${Math.round(t / 100) / 10}k t` : `${Math.round(t)} t`)
/** EMERALD SEXTANT → Emerald Sextant */
export const nice = (s) => String(s ?? "").toLowerCase().replace(/(^|[\s.-])\p{L}/gu, (c) => c.toUpperCase()).replace("Sp. Z O.O.", "Sp. z o.o.")
