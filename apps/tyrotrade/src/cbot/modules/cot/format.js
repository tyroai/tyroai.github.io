import { localeToIntl } from "@/lib/numberLocale"

export const DASH = "—"
const missing = (v) => v === null || v === undefined || Number.isNaN(v)

/**
 * Sayı biçimleyiciler dile bağlı. Eksik değer ASLA 0 yazılmaz: "—" döner.
 * Yüzde işareti sözlükte (TR `{sign}%{v}`, EN `{sign}{v}%`): kod yalnız işareti ve mutlak
 * değeri verir, böylece eksi işareti her dilde doğru yere düşer.
 */
export function makeCotFormat(locale, t) {
  const intl = localeToIntl(locale)
  const plain = new Intl.NumberFormat(intl, { maximumFractionDigits: 0 })
  const signed = new Intl.NumberFormat(intl, { maximumFractionDigits: 0, signDisplay: "exceptZero" })
  const one = new Intl.NumberFormat(intl, { minimumFractionDigits: 1, maximumFractionDigits: 1 })
  const month = new Intl.DateTimeFormat(intl, { month: "short", year: "2-digit", timeZone: "UTC" })
  return {
    int: (v) => (missing(v) ? DASH : plain.format(v)),
    signed: (v) => (missing(v) ? DASH : signed.format(v)),
    pct: (v) => {
      if (missing(v)) return DASH
      const abs = Math.abs(v)
      // "-0,0%" yazılmasın: eksi yalnız gösterilen sayı sıfırdan farklıysa.
      const sign = v < 0 && Number(abs.toFixed(1)) > 0 ? "-" : ""
      return t("cbot.cot.pct", { sign, v: one.format(abs) })
    },
    monthYear: (iso) => month.format(new Date(`${iso}T00:00:00Z`)),
  }
}
