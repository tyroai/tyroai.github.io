/**
 * Gerçekleşen gider satırının panelde hangi gruba düştüğü.
 *
 * Grup normalde MASRAF KODUdur ve adı satırın sınıfı / açıklamasıdır. Ortak
 * "yansıtma" kodları (720089 "198 GENEL MUHASEBE YANSITMA", 720088) her türlü
 * işin yazıldığı genel hesaplar: orada satırlar AÇIKLAMALARINA göre ayrı
 * gruplanır, yoksa ilgisiz işler tek grupta toplanıp ilk satırın adını alıyordu
 * (PRJ000002826: rebate faturası "MARINE CARGO INSURANCE POLICY" grubunda).
 * Toplam değişmez. Ayrıntı: docs/features/sefer-takibi.md.
 */
export const SHARED_EXPENSE_CODES: ReadonlySet<string> = new Set(["720089", "720088"])

export function realizedGroup(r: Record<string, unknown>): { key: string; code: string; name: string } {
  const code = String(r["mserp_expenseid"] ?? "").trim() || "—"
  const description = String(r["mserp_description"] ?? "").trim()
  if (SHARED_EXPENSE_CODES.has(code) && description) return { key: `${code}|${description}`, code, name: description }
  const name = String(r["mserp_refexpenseid"] ?? "").trim() || description || code
  return { key: code, code, name }
}
