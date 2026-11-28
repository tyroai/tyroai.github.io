/**
 * Crop Progress saf mantığı (React yok): seri seçimi, hafta hizalama, mevsim karşılaştırması.
 * Veri: `crop-progress.json` → `national[seri]` sütunlu haftalık geçmiş, `report.tables` son rapor.
 */

/** PNG alt satırı ve kaynak anlatımı için tek ad. */
export const SOURCE_NAME = "USDA NASS · Crop Progress"

/** Ürün → NASS ürünleri. Buğday iki ayrı seridir (kış/bahar); toplam buğday raporda yoktur. */
export const PRODUCT_CROPS = {
  corn: ["corn"],
  wheat: ["winterWheat", "springWheat"],
  soybean: ["soybean"],
}

// Mahsul döngüsü sırası; Condition en sonda (seçicide ve varsayılan seçimde ayrı tutulur).
const STAGE_ORDER = [
  "planted",
  "emerged",
  "silking",
  "blooming",
  "headed",
  "settingPods",
  "dough",
  "dented",
  "droppingLeaves",
  "mature",
  "harvested",
  "condition",
]

const stageRank = (stage) => {
  const i = STAGE_ORDER.indexOf(stage)
  return i < 0 ? STAGE_ORDER.length : i
}

export const splitKey = (key) => {
  const [crop, stage] = key.split(":")
  return { crop, stage }
}

export const yearOf = (iso) => Number(String(iso).slice(0, 4))

const DAY = 86400000

/** Hafta sonu (pazar) tarihleri yılın k'inci pazarıdır: ceil(yılınGünü / 7) iki yılda da aynı haftaya düşer. */
export function seasonWeek(iso) {
  const d = new Date(`${iso}T00:00:00Z`)
  const doy = Math.floor((d.getTime() - Date.UTC(d.getUTCFullYear(), 0, 1)) / DAY) + 1
  return Math.ceil(doy / 7)
}

/** Yılın `week`'inci pazarı (YYYY-MM-DD): geçmiş yılın hafta etiketini bu yıla taşımak için. */
export function weekEndingDate(year, week) {
  const jan1 = new Date(Date.UTC(year, 0, 1)).getUTCDay()
  const firstSunday = jan1 === 0 ? 1 : 8 - jan1
  return new Date(Date.UTC(year, 0, firstSunday + 7 * (week - 1))).toISOString().slice(0, 10)
}

export const addDays = (iso, days) => new Date(Date.parse(iso) + days * DAY).toISOString().slice(0, 10)

/** a − b; biri eksikse null (eksik 0 sayılmaz). */
export const diff = (a, b) => (a == null || b == null ? null : a - b)

/** Serinin en yeni haftası. */
export function latestRow(series) {
  const i = series.period.length - 1
  if (i < 0) return null
  return {
    period: series.period[i],
    value: series.value[i],
    previous: series.previous[i],
    lastYear: series.lastYear[i],
    average: series.average[i],
  }
}

/** Ürünün serileri (ürün sırası → aşama sırası); `inLatest`: son raporda hâlâ yayınlanıyor mu. */
export function listSeries(data, product) {
  const crops = PRODUCT_CROPS[product] ?? []
  const inReport = new Set((data?.report?.tables ?? []).map((t) => t.key))
  return Object.entries(data?.national ?? {})
    .map(([key, series]) => ({ key, ...splitKey(key), series, last: latestRow(series), inLatest: inReport.has(key) }))
    .filter((s) => crops.includes(s.crop) && s.last)
    .sort((a, b) => crops.indexOf(a.crop) - crops.indexOf(b.crop) || stageRank(a.stage) - stageRank(b.stage))
}

/**
 * Varsayılan seri: son raporda yayınlanan en ileri aşama (Condition hariç; yalnız o varsa o).
 * Raporda hiçbiri yoksa (kapanış sonrası) en yeni dönemli seri.
 */
export function pickDefault(list) {
  const live = list.filter((s) => s.inLatest)
  const pool = live.length ? live : list
  const staged = pool.filter((s) => s.stage !== "condition")
  const pick = (staged.length ? staged : pool).reduce(
    (best, s) =>
      !best || s.last.period > best.last.period || (s.last.period === best.last.period && stageRank(s.stage) > stageRank(best.stage))
        ? s
        : best,
    null,
  )
  return pick?.key ?? null
}

/**
 * Mevsim karşılaştırması: bu yıl · geçen yıl · 5 yıl ort., hafta sırasına göre.
 * Geçen yıl: NASS'ın o satıra yazdığı değer; yoksa (NA) geçen yılın aynı haftadaki kendi satırı;
 * ikisi de yoksa null. Bu yılda henüz satırı olmayan haftalarda geçen yılın gerçek değeri gösterilir.
 * Aralıktaki hiç verisi olmayan haftalar da satır olarak kalır (değerleri null): zaman ekseni
 * sıkışmasın, rapor yayınlanmayan haftalar çizgide boşluk olarak görünsün.
 */
export function buildSeason(series, year) {
  const cur = new Map()
  const prev = new Map()
  series.period.forEach((period, i) => {
    const row = { period, value: series.value[i], lastYear: series.lastYear[i], average: series.average[i] }
    const y = yearOf(period)
    if (y === year) cur.set(seasonWeek(period), row)
    else if (y === year - 1) prev.set(seasonWeek(period), row)
  })
  const weeks = [...cur.keys(), ...prev.keys()]
  if (!weeks.length) return []
  const rows = []
  for (let w = Math.min(...weeks); w <= Math.max(...weeks); w++) {
    const c = cur.get(w)
    const p = prev.get(w)
    rows.push({
      week: w,
      period: c?.period ?? weekEndingDate(year, w),
      thisYear: c?.value ?? null,
      lastYear: c ? (c.lastYear ?? p?.value ?? null) : (p?.value ?? null),
      average: c?.average ?? null,
    })
  }
  return rows
}

/**
 * Geçen yıl çizgisindeki iç boşluklar: geçen yılın değeri olan iki hafta arasında raporu yayınlanmamış
 * (ya da NA) haftalar. Mevsim başı ve sonundaki boşluk sayılmaz (o haftalarda rapor zaten çıkmaz).
 * Aralıklar geçen yılın hafta sonu tarihleriyle döner: [{ from, to, n }].
 */
export function lastYearGaps(rows, year) {
  let first = -1
  let last = -1
  rows.forEach((r, i) => {
    if (r.lastYear == null) return
    if (first < 0) first = i
    last = i
  })
  const gaps = []
  let open = null
  for (let i = first; first >= 0 && i <= last; i++) {
    if (rows[i].lastYear == null) {
      open = open ?? { from: rows[i].week, to: rows[i].week, n: 0 }
      open.to = rows[i].week
      open.n += 1
    } else if (open) {
      gaps.push(open)
      open = null
    }
  }
  return gaps.map((g) => ({ from: weekEndingDate(year - 1, g.from), to: weekEndingDate(year - 1, g.to), n: g.n }))
}

/** Bu haftanın değeri ve karşılaştırmaları; farklar yüzde PUAN. */
export function snapshotOf(last) {
  if (!last) return null
  return {
    period: last.period,
    value: last.value,
    previous: last.previous,
    lastYear: last.lastYear,
    average: last.average,
    vsPrevious: diff(last.value, last.previous),
    vsLastYear: diff(last.value, last.lastYear),
    vsAverage: diff(last.value, last.average),
  }
}

/** Eyalet tablosunda "—" çıkaran bir hücre var mı (Condition'ın sabit eksikleri ayrı notla anlatılır). */
export function tableHasMissing(table) {
  if (!table || table.stage === "condition") return false
  const n = table.national
  if (n && [n.value, n.previous, n.lastYear, n.average].some((v) => v == null)) return true
  return table.states.some((r) => r.slice(1, 5).some((v) => v == null))
}

/** Son rapordaki tablo (yoksa null). */
export const reportTable = (data, key) => (data?.report?.tables ?? []).find((t) => t.key === key) ?? null

/** Eyalet satırı dizisi → nesne. [ad, değer, geçen hafta, geçen yıl, ort., (kategoriler)] */
export const stateRow = (r) => ({
  name: r[0],
  value: r[1],
  previous: r[2],
  lastYear: r[3],
  average: r[4],
  categories: r[5] ?? null,
})

/** Son rapor ile verinin yaşı (gün); sezon dışında yeni rapor beklenmediğini göstermek için. */
export function ageInDays(period, now = new Date()) {
  if (!period) return null
  return Math.floor((now.getTime() - Date.parse(period)) / DAY)
}
