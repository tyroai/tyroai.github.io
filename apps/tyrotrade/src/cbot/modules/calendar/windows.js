// Takvim penceresi matematiği: tekrarlayan "AA-GG" aralıkları, yıl sonunu saranlar dahil.
// Hem tarayıcı hem veri hattı aracı kullanır; bağımlılığı yok.

// Artık yıl dışı takvimde ayların başlangıç gün sırası. El kitabı belirli bir yıl vermez,
// "usual" tarih verir: Şubat'ın 29'u yoktur, bu yüzden 365 günlük tek bir eksen yeter.
const MONTH_START = [0, 31, 59, 90, 120, 151, 181, 212, 243, 273, 304, 334]
const MONTH_DAYS = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31]

export const YEAR_DAYS = 365

/** `"MM-DD"` → 0..364; geçersiz ya da boşsa null. */
export function dayIndex(mmdd) {
  const m = /^(\d{2})-(\d{2})$/.exec(mmdd ?? "")
  if (!m) return null
  const month = Number(m[1])
  const day = Number(m[2])
  if (month < 1 || month > 12 || day < 1 || day > MONTH_DAYS[month - 1]) return null
  return MONTH_START[month - 1] + day - 1
}

/** Bugünün eksendeki sırası; 29 Şubat 28 Şubat'a düşer (eksende 29 Şubat yok). */
export function dayIndexOfDate(date) {
  const month = date.getMonth()
  return MONTH_START[month] + Math.min(date.getDate(), MONTH_DAYS[month]) - 1
}

/** Bugün çizgisinin eksendeki konumu: günün ortası, 0..1. */
export function todayFraction(date) {
  return (dayIndexOfDate(date) + 0.5) / YEAR_DAYS
}

/** Bitiş DAHİL; başlangıç bitişten büyükse pencere yıl sonunu sarar (örn. 25 Eyl → 1 Şub). */
export function inWindow(index, start, end) {
  if (index == null || start == null || end == null) return false
  return start <= end ? index >= start && index <= end : index >= start || index <= end
}

/** Pencereyi eksene sığan parçalara böler: sarıyorsa iki parça. [başlangıç, bitiş] dahil sıralar. */
export function windowSegments(start, end) {
  if (start == null || end == null) return []
  return start <= end ? [[start, end]] : [[start, YEAR_DAYS - 1], [0, end]]
}

/** Pencerenin gün uzunluğu (bitiş dahil); sarmayı hesaba katar. */
export function spanDays(start, end) {
  if (start == null || end == null) return null
  return ((end - start + YEAR_DAYS) % YEAR_DAYS) + 1
}

/** başla ≤ en yoğun başı ≤ en yoğun sonu ≤ bitir: dairesel sırayla, başlangıçtan sayılarak. */
export function isOrdered(begin, activeStart, activeEnd, end) {
  const from = [activeStart, activeEnd, end].map((i) => (i == null || begin == null ? null : (i - begin + YEAR_DAYS) % YEAR_DAYS))
  if (from.includes(null)) return false
  return from[0] <= from[1] && from[1] <= from[2]
}

export { MONTH_START, MONTH_DAYS }
