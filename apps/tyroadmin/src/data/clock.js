// Panelin saati: bütün kurgusal geçmiş bugüne göre kayar. Açılışta bir kez okunur.
import { addDays, DAY, today } from "@tyro/ui"
import { isWorkday } from "@tyro/world"

export const NOW = Date.now()
export const TODAY = today()
export const SPAN = 30
/** Son 30 gün, eskiden yeniye (sonuncusu bugün) */
export const DAYS = Array.from({ length: SPAN }, (_, i) => addDays(TODAY, i - SPAN + 1))
export const workday = (d) => isWorkday(d)
export const HOUR = 3600000
export const MIN = 60000
/** Zaman damgası → DAYS'teki sıra (dışındaysa -1 ya da SPAN) */
export const dayIndex = (t) => { const d = new Date(t), i = Math.round((new Date(d.getFullYear(), d.getMonth(), d.getDate()) - DAYS[0]) / DAY); return i < 0 ? -1 : Math.min(i, SPAN) }
export const hourOf = (t) => { const d = new Date(t); return d.getHours() + d.getMinutes() / 60 }
