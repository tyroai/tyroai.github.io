import { diff } from "./compare"
import { entriesOf, groupsFor, periodsAt, priorPeriod } from "./model"

const HISTORY = 8

/**
 * Dashboard özeti: ABD (yerel birim) bilançosundan bir kalem — son yayındaki en yeni pazarlama
 * yılı — ve önceki yayına göre değişimi. Önceki yayında o yıl yoksa değişim `null` ("—"), 0 değil.
 * `history`: SEÇİLİ pazarlama yılının son raporlardaki tahmini ({ value, date }, eskiden yeniye); kartın altındaki
 * "önceki yayına göre" farkıyla aynı hikâyeyi anlatır.
 */
export function figureOf(index, product, id) {
  const group = groupsFor(index, product).find((g) => g.id === "United States|domestic")
  const entry = group && entriesOf(group, product).find((e) => e.id === id)
  if (!entry) return null
  const i = index.dates.length - 1
  const periods = periodsAt([entry], i)
  const period = periods.at(-1)
  const value = period ? entry.get(period, i) : null
  if (value === null) return null
  const previous = i > 0 ? entry.get(period, i - 1) : null
  const lastPeriod = priorPeriod(period)
  return {
    period,
    value,
    unit: entry.unit,
    decimals: entry.decimals,
    change: diff(value, previous, entry.decimals),
    date: index.dates[i],
    // Tooltip için: önceki yayındaki değer ve tarihi, geçen sezonun aynı yayındaki değeri.
    previous,
    previousDate: i > 0 ? index.dates[i - 1] : null,
    lastPeriod,
    lastYear: lastPeriod ? entry.get(lastPeriod, i) : null,
    history: index.dates
      .map((date, k) => ({ value: entry.get(period, k), date }))
      .filter((h) => h.value !== null)
      .slice(-HISTORY),
  }
}

/** ABD sonuç stoku: Dashboard'un ana WASDE göstergesi. */
export const endingStocksOf = (index, product) => figureOf(index, product, "ending")
