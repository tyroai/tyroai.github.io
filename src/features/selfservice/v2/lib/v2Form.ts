import { ADVANCE_PURPOSES, COMPANIES, EXPENSE_CATEGORY_PAIRS } from "@/data/hrValues"
import { OWN, SELF } from "@/lib/expenseHead"
import { OTHER_LOCATION, matchLocation } from "@/lib/advanceLocations"
import type { V2Drafts } from "@/features/selfservice/v2/lib/v2Api"

/**
 * Taslağın Düzenle'si: ERP'deki taslak → talep formunun başlangıç değerleri (`useRequestForm` ›
 * `initial`: `{ values }` ya da masrafta `{ head, rows }`). Form her zamanki formdur; gönderince
 * yazıcı taslağı yerinde günceller (`v2Writer.ts` › düzenleme hedefi).
 */

type Advance = V2Drafts["advances"][number]
type Expense = V2Drafts["expenses"][number]

/** "YYYY-AA-GG" → yerel gün; yoksa bugün. */
function dayOf(value: string | null): Date {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(value ?? "")
  if (!m) return new Date(new Date().setHours(0, 0, 0, 0))
  return new Date(+m[1], +m[2] - 1, +m[3])
}

const fold = (v: string) => v.trim().toLocaleLowerCase("tr")
const PURPOSE_KEY = new Map(
  Object.entries(ADVANCE_PURPOSES as Record<string, string>).map(([k, erp]) => [fold(erp), k]),
)
// ERP kodu 30 karakterde kesik: eşleme kesik değerle (`v2Categories.ts` ile aynı kural).
const cut = (v: string) => fold([...v].slice(0, 30).join(""))
const CATEGORY_TITLE = new Map(
  (EXPENSE_CATEGORY_PAIRS as [string, string][]).map(([title, value]) => [cut(value), title]),
)
const amountText = (n: number | null) => (n == null ? "" : String(n).replace(".", ","))
// F&O şirket kodunu küçük harfle döndürebilir ("dane"); formun listesi büyük harfle.
const known = (code: string) => {
  const c = String(code ?? "")
    .trim()
    .toUpperCase()
  return c && (COMPANIES as Record<string, unknown>)[c] ? c : ""
}
const companyOf = (code: string) => known(code) || OWN

export function advanceForm(a: Advance) {
  return {
    values: {
      date: dayOf(a.date),
      amount: amountText(a.amount),
      currency: a.currency || "TRY",
      purpose: PURPOSE_KEY.get(fold(a.purpose)) ?? "other",
      // Gidilecek yer ERP'nin lokasyon kodu; listede olmayan yazı "Diğer" olur, boş kalmaz.
      destination: a.destination ? (matchLocation(a.destination) ?? OTHER_LOCATION) : "",
      company: known(a.company),
      payment: a.payment,
      document: a.undocumented ? "undocumented" : "documented",
    },
  }
}

export function expenseForm(e: Expense) {
  return {
    head: { owner: SELF, company: companyOf(e.company), title: e.title || null },
    rows: e.lines.map((l) => ({
      date: dayOf(l.date ?? e.date),
      amount: amountText(l.amount),
      currency: l.currency || "TRY",
      category: CATEGORY_TITLE.get(cut(l.category)) ?? l.category,
      note: l.note,
      receipt: l.receipt,
      firm: l.firm,
      location: l.location,
      people: l.people == null ? "1" : String(l.people),
      ...(l.costCenter ? { costCenter: l.costCenter } : {}),
      ...(l.department ? { department: l.department } : {}),
    })),
  }
}
