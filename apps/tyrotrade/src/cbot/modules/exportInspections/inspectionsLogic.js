// Export Inspections karşılaştırma mantığı: saf fonksiyonlar, React bilmez (tests/unit/cbotExport.test.js).
// Ulusal satır: [date, my, week, value]; hedef satırı: [date, my, week, destIndex, value]. Birim MT.
// Geçiş haftasında aynı tarihin satırları iki MY'ye bölünür (sertifika tarihine göre): MY başı
// toplamı yalnız yeni MY parçasını sayar, "haftalık" rakam ise raporda basıldığı gibi tüm haftadır.
import { isNum, mean, shiftDate } from "../exportSales/numeric"

const AVERAGE_YEARS = 5

export function indexNational(rows) {
  const dayTotal = new Map()
  const dayMy = new Map()
  const part = new Map()
  let latest = null
  for (const [date, my, week, value] of rows) {
    dayTotal.set(date, (dayTotal.get(date) ?? 0) + value)
    dayMy.set(date, Math.max(dayMy.get(date) ?? 0, my))
    part.set(`${my}|${week}`, { date, value })
    if (!latest || date > latest.date || (date === latest.date && my > latest.my)) latest = { date, my, week }
  }
  return { dayTotal, dayMy, part, latest }
}

/** MY'nin `week`. haftasına kadar toplam; aradaki hafta eksikse null (boşluk 0 sayılmaz). */
export function yearToDate(idx, my, week) {
  let sum = 0
  for (let w = 1; w <= week; w++) {
    const p = idx.part.get(`${my}|${w}`)
    if (!p) return null
    sum += p.value
  }
  return sum
}

/**
 * Bir (MY, hafta) için haftalık hacim. Yeni MY'nin satırı o tarihin TÜM haftasını gösterir (rapor gibi);
 * eski MY'nin sonundaki parça yalnız kendi payını gösterir, böylece tarih iki kez sayılmaz.
 */
export function weekVolume(idx, my, week) {
  const p = idx.part.get(`${my}|${week}`)
  if (!p) return null
  return idx.dayMy.get(p.date) === my ? idx.dayTotal.get(p.date) : p.value
}

function averageOver(read, my, week) {
  const values = []
  for (let k = 1; k <= AVERAGE_YEARS; k++) values.push(read(my - k, week))
  return values.every(isNum) ? mean(values) : null
}

/** Rapordaki özet: bu hafta, geçen hafta, geçen yılın aynı haftası, MY başından ve önceki MY'nin aynı noktası. */
export function nationalFigures(rows) {
  if (!rows?.length) return null
  const idx = indexNational(rows)
  const { date, my, week } = idx.latest
  const lastYear = idx.part.get(`${my - 1}|${week}`)
  return {
    date,
    my,
    week,
    lastWeekDate: shiftDate(date, -7),
    lastYearDate: lastYear?.date ?? null,
    thisWeek: weekVolume(idx, my, week),
    lastWeek: idx.dayTotal.get(shiftDate(date, -7)) ?? null,
    lastYearWeek: lastYear ? idx.dayTotal.get(lastYear.date) : null,
    mytd: yearToDate(idx, my, week),
    prevMytd: yearToDate(idx, my - 1, week),
    avg5: averageOver((m, w) => weekVolume(idx, m, w), my, week),
  }
}

/** Güncel MY'nin haftaları (yeniden eskiye): hafta hacmi, geçen yıl, ortalama, MY başından toplamlar. */
export function nationalWeekly(rows) {
  if (!rows?.length) return []
  const idx = indexNational(rows)
  const { my, week } = idx.latest
  return Array.from({ length: week }, (_, i) => {
    const w = week - i
    const date = idx.part.get(`${my}|${w}`)?.date ?? null
    return {
      week: w,
      date,
      volume: weekVolume(idx, my, w),
      lastWeek: date ? (idx.dayTotal.get(shiftDate(date, -7)) ?? null) : null,
      lastYear: weekVolume(idx, my - 1, w),
      avg5: averageOver((m, k) => weekVolume(idx, m, k), my, w),
      mytd: yearToDate(idx, my, w),
      prevMytd: yearToDate(idx, my - 1, w),
    }
  })
}

/** Pazarlama haftasına göre çizgiler. `mode`: "weekly" (hafta hacmi) | "cumulative" (MY başından). */
export function nationalSeries(rows, mode) {
  if (!rows?.length) return []
  const idx = indexNational(rows)
  const { my } = idx.latest
  const read = mode === "cumulative" ? (m, w) => yearToDate(idx, m, w) : (m, w) => weekVolume(idx, m, w)
  let last = 1
  for (const [, rmy, week] of rows) if ((rmy === my || rmy === my - 1) && week > last) last = week
  return Array.from({ length: last }, (_, i) => ({
    week: i + 1,
    current: read(my, i + 1),
    lastYear: read(my - 1, i + 1),
    avg5: averageOver(read, my, i + 1),
  }))
}

const pick = (value, available) => (available ? value : null)

/**
 * Hedef sıralaması. `basis`: "week" (son hafta) | "mytd" (MY başından). Geçen hafta ve geçen yıl yalnız
 * ulusal seride o hafta varsa, önceki MY başından toplam yalnız tüm haftalar varsa (ve hedef penceresi
 * onları kapsıyorsa) dolu gelir; yoksa null.
 * Satır yokluğu "o hafta sevkiyat yok" demektir (0), çünkü hafta ulusal seride bilinir.
 */
export function destinationRanking(dest, nationalRows, basis, limit = 15) {
  if (!dest?.rows?.length || !nationalRows?.length) return null
  const idx = indexNational(nationalRows)
  const { date, my, week } = idx.latest
  const lastWeekDate = shiftDate(date, -7)
  const lastYearDate = idx.part.get(`${my - 1}|${week}`)?.date ?? null
  const prevYtd = yearToDate(idx, my - 1, week)
  const prevStart = idx.part.get(`${my - 1}|1`)?.date ?? null
  const from = dest.rows.reduce((m, r) => (r[0] < m ? r[0] : m), date)
  const acc = dest.names.map(() => ({ thisWeek: 0, lastWeek: 0, lastYear: 0, mytd: 0, prevMytd: 0 }))
  for (const [d, rmy, rweek, di, value] of dest.rows) {
    const a = acc[di]
    if (d === date) a.thisWeek += value
    if (d === lastWeekDate) a.lastWeek += value
    if (d === lastYearDate) a.lastYear += value
    if (rmy === my && rweek <= week) a.mytd += value
    if (rmy === my - 1 && rweek <= week) a.prevMytd += value
  }
  // Karşılaştırma yalnız hedef penceresi o haftaları kapsıyorsa dolu gelir; yoksa 0 değil null.
  const has = {
    lastWeek: idx.dayTotal.has(lastWeekDate) && lastWeekDate >= from,
    lastYear: lastYearDate !== null && lastYearDate >= from,
    prevMytd: prevYtd !== null && prevStart !== null && prevStart >= from,
  }
  const nationalTotal = basis === "week" ? idx.dayTotal.get(date) : yearToDate(idx, my, week)
  const key = basis === "week" ? "thisWeek" : "mytd"
  const all = acc
    .map((a, i) => ({
      name: dest.names[i],
      thisWeek: a.thisWeek,
      lastWeek: pick(a.lastWeek, has.lastWeek),
      lastYear: pick(a.lastYear, has.lastYear),
      mytd: a.mytd,
      prevMytd: pick(a.prevMytd, has.prevMytd),
    }))
    .filter((r) => r.thisWeek || r.lastWeek || r.lastYear || r.mytd || r.prevMytd)
    .sort((a, b) => b[key] - a[key])
  // Sıralamada yalnız ölçütte hacmi olanlar görünür; kalan her hedef (geçen yıl alıp bu yıl almayanlar
  // dahil) "diğer" satırına girer, böylece sütun toplamları ulusal rakamla tutar.
  const shown = all.filter((r) => r[key] > 0).slice(0, limit)
  const rest = all.filter((r) => !shown.includes(r))
  const sum = (field) => (rest.length && rest.every((r) => isNum(r[field])) ? rest.reduce((s, r) => s + r[field], 0) : null)
  const share = (v) => (isNum(nationalTotal) && nationalTotal > 0 ? (v / nationalTotal) * 100 : null)
  return {
    date,
    my,
    week,
    lastWeekDate,
    lastYearDate,
    rows: shown.map((r) => ({ ...r, share: share(r[key]) })),
    other: rest.length
      ? {
          count: rest.length,
          thisWeek: sum("thisWeek"),
          lastWeek: sum("lastWeek"),
          lastYear: sum("lastYear"),
          mytd: sum("mytd"),
          prevMytd: sum("prevMytd"),
          share: share(rest.reduce((s, r) => s + r[key], 0)),
        }
      : null,
  }
}

export const inspectionRows = (data, product) => (data?.national?.[product]?.length ? data.national[product] : null)
export const inspectionDest = (data, product) => data?.destinations?.[product] ?? null
