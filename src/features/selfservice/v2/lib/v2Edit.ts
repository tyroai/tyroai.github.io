import type { V2Drafts, V2Line } from "@/features/selfservice/v2/lib/v2Api"

/**
 * Taslak düzenleme: ekrandaki alanlar → v2 görevlisinin girdisi. Görevli kaydı baştan doğrular
 * (bugünkü Self Servis'in kuralları) ve ERP formun kurallarını uygular; burada yalnız taslağın
 * değişmeyen alanları korunur ve seçenek değerleri ERP'nin beklediği biçime çevrilir.
 */

type Advance = V2Drafts["advances"][number]
type Values = Record<string, string>

// Seçenek değerleri (`erpPayloads.js` › PAYMENT_VALUE, UNDOCUMENTED_VALUE, LOCATION_VALUE).
const BANK = 200000000
const CASH = 200000001
const DOCUMENTED = 200000000
const UNDOCUMENTED = 200000001
const ABROAD = 200000000
const DOMESTIC = 200000001

/** "1.234,5" ya da "1234.5" → 1234.5; boş ya da bozuksa `null`. */
export function numberOf(text: unknown): number | null {
  const s = String(text ?? "")
    .trim()
    .replace(/\s/g, "")
  if (!s) return null
  const normal = s.includes(",") ? s.replace(/\./g, "").replace(",", ".") : s
  const n = Number(normal)
  return Number.isFinite(n) ? n : null
}

export const advanceValues = (a: Advance): Values => ({
  amount: String(a.amount ?? ""),
  currency: a.currency,
  rate: a.currency && a.currency !== "TRY" && a.rate ? String(a.rate) : "",
  destination: a.destination,
})

/** Avansın tamamı (görevli bütün alanları ister); değişen yalnız formdakiler. */
export function advanceInput(a: Advance, v: Values) {
  const currency = (v.currency || a.currency || "TRY").trim().toUpperCase()
  return {
    number: a.number,
    date: a.date,
    amount: numberOf(v.amount),
    currency,
    purpose: a.purpose,
    destination: (v.destination ?? a.destination).trim(),
    company: a.company,
    payment: a.payment === "cash" ? CASH : BANK,
    undocumented: a.undocumented ? UNDOCUMENTED : DOCUMENTED,
    // TRY'de kur gönderilmez (formda da yok); boş = sistem kuru.
    ...(currency !== "TRY" && numberOf(v.rate) ? { rate: numberOf(v.rate) } : {}),
  }
}

export const lineValues = (l: V2Line): Values => ({
  category: l.category,
  amount: String(l.amount ?? ""),
  currency: l.currency,
  note: l.note,
  firm: l.firm,
  receipt: l.receipt,
  people: String(l.people ?? 1),
  costCenter: l.costCenter,
  department: l.department,
})

export function lineInput(l: V2Line, v: Values) {
  return {
    id: l.id,
    costType: (v.category ?? l.category).trim(),
    date: l.date,
    amount: numberOf(v.amount),
    currency: (v.currency || l.currency || "TRY").trim().toUpperCase(),
    receipt: (v.receipt ?? l.receipt).trim(),
    location: l.location === "abroad" ? ABROAD : DOMESTIC,
    note: (v.note ?? l.note).trim(),
    firm: (v.firm ?? l.firm).trim(),
    people: Number.parseInt(v.people || String(l.people ?? 1), 10),
    costCenter: (v.costCenter ?? l.costCenter).trim(),
    department: (v.department ?? l.department).trim(),
  }
}
