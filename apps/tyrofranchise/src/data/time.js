// Zaman: bütün üretim "bugüne göre gün" (0 = bugün, eksi = geçmiş) tam sayılarıyla çalışır. 25 nokta: 24 kapanmış ay + bugün.
import { isWorkday } from "@tyro/world/calendar.js"
import { addDays, addMonths, daysBetween, iso, today } from "@tyro/ui/lib/format.js"

export const TODAY = today()
export const NOW = 24            // içinde bulunulan ay
export const LAST = NOW - 1      // son kapanan ay (hakediş dönemi)
export const POINTS = NOW + 1
export const dateOf = (n) => addDays(TODAY, n)
export const offsetOf = (d) => daysBetween(TODAY, d)
/** Ay sırası → ayın ilk günü (Date) */
export const monthDate = (m) => addMonths(TODAY, m - NOW)
/** Ay sırası ↔ "2026-12" */
export const monthKey = (m) => iso(monthDate(m)).slice(0, 7)
export const monthFrom = (key) => { const [y, m] = String(key ?? "").split("-").map(Number); const i = NOW + (y - TODAY.getFullYear()) * 12 + (m - 1 - TODAY.getMonth()); return i >= 0 && i <= NOW ? i : null }
/** START[m]: ayın ilk günü, END[m]: ayın son günü (bugünkü ay için 0) */
export const START = Array.from({ length: POINTS + 1 }, (_, m) => offsetOf(monthDate(m)))
export const END = Array.from({ length: POINTS }, (_, m) => (m === NOW ? 0 : START[m + 1] - 1))
const table = new Int8Array(-START[0] + 1)
for (let m = 0, d = START[0]; d <= 0; d++) { while (m < NOW && d >= START[m + 1]) m++; table[d - START[0]] = m }
/** Gün → ay sırası (pencere dışında −1) */
export const monthOf = (d) => (d < START[0] || d > 0 ? -1 : table[d - START[0]])
/** n gün sonraki ilk iş günü (gün sayısı) */
export function workdayAfter(n) { let k = n; while (!isWorkday(dateOf(k))) k++; return k }
