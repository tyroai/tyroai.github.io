import { getNumberFormat } from "@/lib/intl-cache"

// Türk lirası her dilde "₺" ("TRY 20,330" değil): dar kutuda yer kaplamasın. Öteki para
// birimleri dilin simgesiyle kalır ("$" ile "CA$" karışmasın).
export const moneyDisplay = (currency: string) =>
  currency === "TRY" ? ({ currencyDisplay: "narrowSymbol" } as const) : null

/** Tutar, para birimiyle (Self Servis, Onaylarım, çan, Kadran aynı biçim). */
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
    // ERP'nin para birimi kodu ISO değilse (ör. "TL"): sayı + kod.
    return `${getNumberFormat(locale, { maximumFractionDigits: 2 }).format(amount)} ${currency}`
  }
}
