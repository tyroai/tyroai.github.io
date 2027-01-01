// Takvim: haftalar ve Ramazan, bayram, yılbaşı payları. Hareketli günler gerçek takvimden gelir (@tyro/world).
import { MOVING } from "@tyro/world"
import { DAY, addDays, iso, parseIso, today, weekStart } from "@tyro/ui"

/** Geçmiş hafta sayısı (4 yıl) ve ileri hafta sayısı */
export const N = 209, H = 60, T = N + H
/** İlk tahmin haftasının pazartesisi: içinde bulunduğumuz hafta */
export const NOW = weekStart(today())
/** Bütün haftalar tek dizide: 0…N−1 geçmiş, N…T−1 gelecek ("mutlak hafta") */
export const ALL = Array.from({ length: T }, (_, i) => addDays(NOW, (i - N) * 7))
export const WEEKS = ALL.slice(0, N), AHEAD = ALL.slice(N)
/** Tarihin mutlak haftası (kesirsiz) */
export const weekIndex = (d) => N + Math.round((weekStart(typeof d === "string" ? parseIso(d) : d) - NOW) / (7 * DAY))

const MORE = { 2022: ["2022-04-02", "2022-05-02", "2022-07-09"], 2029: ["2029-01-16", "2029-02-14", "2029-04-24"], 2030: ["2030-01-05", "2030-02-04", "2030-04-13"] }
const SPAN = Object.entries({ ...MORE, ...MOVING }).map(([y, s]) => { const [a, r, k] = s.map(parseIso); return { year: +y, once: [addDays(a, -21), a], ramazan: [a, r], bayram: [r, addDays(r, 4)], kurban: [addDays(k, -1), addDays(k, 5)], yilbasi: [new Date(+y - 1, 11, 29), new Date(+y, 0, 4)] } })
export const CAL = ["ramazan", "once", "bayram", "kurban", "yilbasi"]
export const CAL_NAME = { ramazan: "Ramazan", once: "Ramazan öncesi", bayram: "Ramazan Bayramı", kurban: "Kurban Bayramı", yilbasi: "Yılbaşı" }

const cache = new Map()
/** Hafta başına takvim payları: Float64Array[T × 5]. shift: { kurban: 11 } günleri kaydırır ("takvim değişmeseydi" sorusu için) */
export function calendar(shift = {}) {
  const key = JSON.stringify(shift)
  if (!cache.has(key)) {
    const out = new Float64Array(T * CAL.length)
    CAL.forEach((k, q) => SPAN.forEach((y) => {
      const a = +addDays(y[k][0], shift[k] ?? 0), b = +addDays(y[k][1], shift[k] ?? 0)
      for (let i = 0; i < T; i++) { const w = +ALL[i], o = Math.min(w + 7 * DAY, b) - Math.max(w, a); if (o > 0) out[i * CAL.length + q] += Math.min(1, o / (7 * DAY)) }
    }))
    cache.set(key, out)
  }
  return cache.get(key)
}
/** Takvim taşları (sürüklenemez): [{ id, key, year, label, from, to, week, len }]; week ve len kesirli olabilir */
export const STONES = SPAN.flatMap((y) => ["ramazan", "bayram", "kurban", "yilbasi"].map((key) => ({
  id: `${key}-${y.year}`, key, year: y.year, label: CAL_NAME[key], from: y[key][0], to: y[key][1], fixed: true,
  week: N + (y[key][0] - NOW) / (7 * DAY), len: (y[key][1] - y[key][0]) / (7 * DAY),
}))).filter((s) => s.week > 0 && s.week < T).sort((a, b) => a.week - b.week)
/** Sıradaki Kurban ve bir önceki: { next, prev, days } (days: geçen yıla göre kaç gün öne geldi, eksi) */
export const KURBAN = (() => {
  const ks = SPAN.map((y) => y.kurban[0]).sort((a, b) => a - b), i = ks.findIndex((d) => d >= NOW), next = ks[i], prev = ks[i - 1]
  const back = new Date(next.getFullYear() - 1, next.getMonth(), next.getDate())
  return { next: addDays(next, 1), prev: addDays(prev, 1), days: Math.round((back - prev) / DAY) }
})()

const mk = (d) => iso(d).slice(0, 7)
/** Tahminin ayları: bu ay + 11 ay. [{ key: "2027-01", date }] */
export const MONTHS = Array.from({ length: 12 }, (_, i) => { const d = new Date(today().getFullYear(), today().getMonth() + i, 1); return { key: mk(d), date: d, i } })
/** Haftanın gün olarak aylara dağılımı: [["2027-01", 0.43], …] */
export const SPLIT = ALL.map((w) => { const m = new Map(); for (let d = 0; d < 7; d++) { const k = mk(addDays(w, d)); m.set(k, (m.get(k) ?? 0) + 1 / 7) } return [...m] })
/** Ay anahtarı → 0…11 (ufkun dışındaysa undefined) */
export const MONTH_AT = new Map(MONTHS.map((m) => [m.key, m.i]))
/** Bir ayın haftaları ve payları: [[mutlak hafta, pay], …] */
const PARTS_OF = new Map()
SPLIT.forEach((s, i) => s.forEach(([k, f]) => { if (!PARTS_OF.has(k)) PARTS_OF.set(k, []); PARTS_OF.get(k).push([i, f]) }))
export const weeksOfMonth = (key) => PARTS_OF.get(key) ?? []
export const yearBefore = (key) => `${+key.slice(0, 4) - 1}${key.slice(4)}`
/** m aylık ufkun kapsadığı ileri hafta sayısı (çizimin `ahead` değeri) */
export const aheadOf = (m) => Math.max(...weeksOfMonth(MONTHS[m - 1].key).map(([i]) => i)) - N + 1
