// Export Sales karşılaştırma mantığı: saf fonksiyonlar, React bilmez (tests/unit/cbotExport.test.js).
// Satır: [date, my, week, netSales, exports, outstanding, accumulated, nextOutstanding, nextNetSales].
// `my` ve `week` kaynaktan hazır gelir; geçiş haftasında aynı tarih iki satırdır (eski MY'nin
// 53./54. haftası ve yeni MY'nin 1. haftası) ve "güncel" olan yeni MY'dir.
import { daysBetween, isNum, mean } from "./numeric"

const COL = { netSales: 3, exports: 4, outstanding: 5, accumulated: 6, nextOutstanding: 7, nextNetSales: 8 }

export const SALES_METRICS = [
  { id: "netSales", group: "current" },
  { id: "exports", group: "current" },
  { id: "outstanding", group: "current" },
  { id: "accumulated", group: "current" },
  { id: "commitments", group: "current" },
  { id: "nextNetSales", group: "next" },
  { id: "nextOutstanding", group: "next" },
]

/** Toplam taahhüt = birikmiş ihracat + açık satış; bileşenlerden biri eksikse null. */
export function metricValue(row, id) {
  if (!row) return null
  if (id === "commitments") {
    return isNum(row[COL.accumulated]) && isNum(row[COL.outstanding]) ? row[COL.accumulated] + row[COL.outstanding] : null
  }
  return isNum(row[COL[id]]) ? row[COL[id]] : null
}

function indexRows(rows) {
  const byKey = new Map()
  let latest = null
  for (const r of rows) {
    byKey.set(`${r[1]}|${r[2]}`, r)
    if (!latest || r[0] > latest[0] || (r[0] === latest[0] && r[1] > latest[1])) latest = r
  }
  return { byKey, latest }
}

/** Önceki n pazarlama yılının AYNI haftasının hepsi varsa ortalama; biri bile yoksa null. */
export function yearAverage(byKey, my, week, id, n) {
  const values = []
  for (let k = 1; k <= n; k++) values.push(metricValue(byKey.get(`${my - k}|${week}`), id))
  return values.every(isNum) ? mean(values) : null
}

/**
 * Son hafta: geçen hafta = AYNI MY'de bir önceki hafta ve tam 7 gün önce; geçen yıl = önceki MY'nin
 * aynı pazarlama haftası; 3 ve 5 yıllık ortalama = yalnız tüm yıllar varsa. MY'nin 1. haftasında
 * geçen hafta yoktur (null): önceki hafta başka bir pazarlama yılına aittir.
 */
export function compareSales(rows) {
  if (!rows?.length) return null
  const { byKey, latest } = indexRows(rows)
  const [date, my, week] = latest
  const before = byKey.get(`${my}|${week - 1}`)
  const previous = before && daysBetween(date, before[0]) === 7 ? before : null
  const lastYear = byKey.get(`${my - 1}|${week}`) ?? null
  return {
    date,
    my,
    week,
    previousDate: previous?.[0] ?? null,
    lastYearDate: lastYear?.[0] ?? null,
    metrics: SALES_METRICS.map((m) => ({
      ...m,
      now: metricValue(latest, m.id),
      previous: metricValue(previous, m.id),
      lastYear: metricValue(lastYear, m.id),
      avg3: yearAverage(byKey, my, week, m.id, 3),
      avg5: yearAverage(byKey, my, week, m.id, 5),
    })),
  }
}

/** Güncel MY, geçen yıl ve 5 yıl ortalaması: pazarlama haftası başına tek gösterge (grafik). */
export function salesWeekSeries(rows, id) {
  if (!rows?.length) return []
  const { byKey, latest } = indexRows(rows)
  const my = latest[1]
  const last = rows.reduce((m, r) => (r[1] === my || r[1] === my - 1 ? Math.max(m, r[2]) : m), 1)
  return Array.from({ length: last }, (_, i) => ({
    week: i + 1,
    current: metricValue(byKey.get(`${my}|${i + 1}`), id),
    lastYear: metricValue(byKey.get(`${my - 1}|${i + 1}`), id),
    avg5: yearAverage(byKey, my, i + 1, id, 5),
  }))
}

/** Dosyadan ürünün satırları; ürün yoksa ya da boşsa null (boş ile hata ayrı durumlardır). */
export const salesRows = (data, product) => (data?.products?.[product]?.length ? data.products[product] : null)
