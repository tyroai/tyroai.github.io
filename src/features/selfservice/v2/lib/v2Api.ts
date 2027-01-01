import { call, oboAssertion } from "@/lib/leaveService"

/**
 * Self Servis v2 görevlisi — tarayıcı tarafı (`api/lib/selfServiceV2.js`). Kişi kimlik belgesinden
 * bulunur; kişi yalnız kendi taslaklarını görür ve değiştirir. Hatalar `LeaveServiceError`
 * (`leaveService.ts` › call): ERP'nin kendi cümlesi `message`te.
 */

export type V2Category = {
  value: string
  text: string
  localization: string
  abroad: boolean
  people: boolean
  max: number | null
}

export type V2Line = {
  id: number
  category: string
  date: string | null
  amount: number | null
  currency: string
  amountTry: number | null
  receipt: string
  location: "domestic" | "abroad"
  note: string
  firm: string
  people: number | null
  costCenter: string
  department: string
  localization: string
}

export type V2Drafts = {
  leaves: {
    id: number
    /** Silinebilir izinlerin durumu: gönderilmemiş · reddedilmiş · iptal edilmiş. */
    status: "draft" | "rejected" | "cancelled"
    type: string
    start: string | null
    end: string | null
    days: number | null
    hours: number | null
    half: "am" | "pm" | null
  }[]
  advances: {
    number: string
    date: string | null
    amount: number | null
    currency: string
    rate: number | null
    amountTry: number | null
    purpose: string
    destination: string
    company: string
    payment: "bank" | "cash"
    undocumented: boolean
  }[]
  expenses: {
    number: string
    title: string
    company: string
    date: string | null
    total: number | null
    lines: V2Line[]
  }[]
}

// Yol: v2 sayfası F&O'ya doğrudan (""), Self Servis sayfası Dataverse sanal tablolarından ("dv").
// Aynı anda tek Self Servis sayfası açık: bağlam açılışta ayarlar (`SelfServiceV2Provider` › via).
let via = ""
export const setV2Via = (next: "" | "dv") => {
  via = next
}
const routed = (path: string) => (via ? `${path}${path.includes("?") ? "&" : "?"}via=${via}` : path)

// Her yazım kişinin belgesini taşır: görevli F&O'ya kişi adına yazar (`api/lib/fnoAsUser.js`).
const post = async (op: string, input: Record<string, unknown>) => {
  const obo = await oboAssertion()
  const { body } = await call(routed(op), {
    method: "POST",
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      ...(obo ? { "X-Tyro-Obo": obo } : {}),
    },
    body: JSON.stringify(input),
  })
  return body as Record<string, unknown>
}

/** Yansıtma şirketinin masraf kategorileri (pasifler hariç). */
export async function readV2Categories(company: string): Promise<V2Category[]> {
  const { body } = await call(routed(`v2-categories?company=${encodeURIComponent(company)}`))
  return ((body as { rows?: V2Category[] }).rows ?? []) as V2Category[]
}

export type V2Unit = { value: string; text: string }
export type V2Units = {
  departments: V2Unit[]
  centers: V2Unit[]
  own: { center: string }
  failed?: boolean
}

/** Kalemin maliyet merkezi ve departman seçenekleri + kişinin kendi merkezi. */
export async function readV2Units(): Promise<V2Units> {
  const { body } = await call(routed("v2-units"))
  return body as unknown as V2Units
}

/**
 * Masraf sahibinin ERP'deki bordro istihdamında departman / maliyet merkezi var mı (görevli
 * `v2-dimension`). `missing`: yok, masraf açılmaz; `company`: o istihdamın şirketi. `owner`
 * boşsa kişinin kendisi; doluysa ona yetki devretmiş kişinin adresi.
 */
export async function readV2Dimension(owner = ""): Promise<{ missing: boolean; company: string }> {
  const q = owner ? `?owner=${encodeURIComponent(owner)}` : ""
  const { body } = await call(routed(`v2-dimension${q}`))
  const b = body as { missing?: boolean; company?: string }
  return { missing: b.missing === true, company: String(b.company ?? "") }
}

/** Kişinin gönderilmemiş taslakları (izin, avans, masraf + kalemleri). */
export async function readV2Drafts(): Promise<V2Drafts> {
  const { body } = await call(routed("v2-drafts"))
  return body as unknown as V2Drafts
}

export const v2 = {
  leave: (input: Record<string, unknown>) => post("v2-leave", input),
  deleteLeave: (id: number) => post("v2-leave-delete", { id }),
  advance: (input: Record<string, unknown>) => post("v2-advance", input),
  updateAdvance: (input: Record<string, unknown>) => post("v2-advance-update", input),
  deleteAdvance: (number: string) => post("v2-advance-delete", { number }),
  expense: (input: Record<string, unknown>) => post("v2-expense", input),
  updateExpense: (input: Record<string, unknown>) => post("v2-expense-update", input),
  deleteExpense: (number: string) => post("v2-expense-delete", { number }),
  line: (input: Record<string, unknown>) => post("v2-line", input),
  updateLine: (input: Record<string, unknown>) => post("v2-line-update", input),
  deleteLine: (id: number) => post("v2-line-delete", { id }),
  file: (input: Record<string, unknown>) => post("v2-file", input),
  submit: (input: {
    kind: "leave" | "advance" | "expense"
    id?: number
    number?: string
    comment?: string
  }) => post("v2-submit", input),
}
