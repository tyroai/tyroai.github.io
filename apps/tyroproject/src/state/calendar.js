// Zaman ekseni: her şey bu haftanın pazartesisine göre. w: hafta sırası (0 bu hafta), d: gün sırası (0 bu pazartesi).
import { holiday } from "@tyro/world"
import { addDays, day, daysBetween, today, weekStart } from "@tyro/ui"

export const FIRST = -26, LAST = 39, WEEKS = LAST - FIRST + 1
export const TODAY = today(), MONDAY = weekStart(TODAY)
/** Bugünün gün sırası (0..6) ve haftanın kalan iş payı */
export const TODAY_D = daysBetween(MONDAY, TODAY)
export const REST = Math.max(0, 5 - TODAY_D) / 5
/** Kürenin yatay yeri, hafta biriminde (0..1) */
export const NOW = TODAY_D / 7
/** Kayma riskine bugünden kaç gün ileriye bakılır */
export const SOON = 45

export const at = (w) => w - FIRST
export const dateAt = (d) => addDays(MONDAY, d)
export const weekDate = (w) => addDays(MONDAY, w * 7)
export const dOf = (date) => daysBetween(MONDAY, date)
export const weekOf = (date) => Math.floor(dOf(date) / 7)
export const weekOfD = (d) => Math.floor(d / 7)
/** Gün sırası → "12 Oca" */
export const when = (d) => day(dateAt(Math.round(d)))
export const inRange = (w) => w >= FIRST && w <= LAST

const days = new Map(), names = new Map()
/** Haftadaki iş günü sayısı (tatiller düşülmüş) */
export function workDays(w) {
  if (!days.has(w)) { let n = 0; for (let i = 0; i < 5; i++) if (!holiday(dateAt(w * 7 + i))) n++; days.set(w, n) }
  return days.get(w)
}
/** Haftadaki tatilin adı ya da null */
export function holidayIn(w) {
  if (!names.has(w)) { let h = null; for (let i = 0; i < 5 && !h; i++) h = holiday(dateAt(w * 7 + i)) ?? null; names.set(w, h) }
  return names.get(w)
}
/** Tatile ya da hafta sonuna denk gelen günü sonraki iş gününe taşır */
export function toWorkday(d) {
  let x = Math.round(d)
  for (let i = 0; i < 14; i++, x++) { const t = dateAt(x), g = t.getDay(); if (g !== 0 && g !== 6 && !holiday(t)) return x }
  return x
}
/** Eksen işaretleri: ay başları [{ w, date }] */
export const MONTHS = (() => {
  const out = []
  for (let w = FIRST; w <= LAST + 1; w++) for (let i = 0; i < 7; i++) { const t = dateAt(w * 7 + i); if (t.getDate() === 1) out.push({ w: w + i / 7, date: t }) }
  return out
})()
