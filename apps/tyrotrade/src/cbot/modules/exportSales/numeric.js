// İki ihracat modülünün ortak, saf sayı yardımcıları. Eksik değer null'dır; 0 sayılmaz.

export const isNum = (v) => typeof v === "number" && Number.isFinite(v)

export const mean = (values) => values.reduce((a, b) => a + b, 0) / values.length

/** Yüzde değişim; taban sıfır ya da negatifse (ör. net satış) anlamlı değildir, null döner. */
export function pctChange(now, base) {
  return isNum(now) && isNum(base) && base > 0 ? (now / base - 1) * 100 : null
}

/** "2026/27" biçimi: pazarlama yılı başlangıç yılından. */
export const myLabel = (my) => `${my}/${String(my + 1).slice(-2)}`

export const DAY_MS = 86_400_000

/** İki ISO tarih arasındaki gün farkı (a − b). */
export const daysBetween = (a, b) => Math.round((Date.parse(`${a}T00:00:00Z`) - Date.parse(`${b}T00:00:00Z`)) / DAY_MS)

/** ISO tarihi n gün kaydırır. */
export const shiftDate = (iso, n) => new Date(Date.parse(`${iso}T00:00:00Z`) + n * DAY_MS).toISOString().slice(0, 10)
