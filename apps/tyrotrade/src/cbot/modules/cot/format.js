import { localeToIntl } from "@/lib/numberLocale"

export const DASH = "—"
const missing = (v) => v === null || v === undefined || Number.isNaN(v)

export function makeCotFormat(locale, t) {
  const intl = localeToIntl(locale)
  const plain = new Intl.NumberFormat(intl, { maximumFractionDigits: 0 })
  const signed = new Intl.NumberFormat(intl, { maximumFractionDigits: 0, signDisplay: "exceptZero" })
  const one = new Intl.NumberFormat(intl, { minimumFractionDigits: 1, maximumFractionDigits: 1 })
  const month = new Intl.DateTimeFormat(intl, { month: "short", year: "2-digit", timeZone: "UTC" })
  return {
    int: (v) => (missing(v) ? DASH : plain.format(v)),
    signed: (v) => (missing(v) ? DASH : signed.format(v)),
    one: (v) => (missing(v) ? DASH : one.format(v)),
    pct: (v) => {
      if (missing(v)) return DASH
      const abs = Math.abs(v)
      const sign = v < 0 && Number(abs.toFixed(1)) > 0 ? "-" : ""
      return t("cbot.cot.pct", { sign, v: one.format(abs) })
    },
    monthYear: (iso) => month.format(new Date(`${iso}T00:00:00Z`)),
  }
}
