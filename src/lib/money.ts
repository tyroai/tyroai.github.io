import { getNumberFormat } from "@/lib/intl-cache"

export const moneyDisplay = (currency: string) =>
  currency === "TRY" ? ({ currencyDisplay: "narrowSymbol" } as const) : null

export function money(amount: number | null | undefined, currency: string, locale: string): string {
  if (amount == null) return "—"
  try {
    return getNumberFormat(locale, {
      style: "currency",
      currency,
      ...moneyDisplay(currency),
      maximumFractionDigits: 2,
    }).format(amount)
  } catch {
    return `${getNumberFormat(locale, { maximumFractionDigits: 2 }).format(amount)} ${currency}`
  }
}
