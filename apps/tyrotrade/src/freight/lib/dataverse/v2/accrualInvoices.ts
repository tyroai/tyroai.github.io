/**
 * Faturası projeye BAĞLANMAMIŞ tahakkuk — gerçekleşen giderde FATURASIYLA gösterilir.
 *
 * Tahakkuk projeye yazılıyor; faturası kesilince tahakkuk kapanıyor ama fatura satırının proje
 * alanı boş kalabiliyor, yani fatura hiçbir projede görünmüyor. Bu liste tahakkuku (masraf no)
 * kesilen faturaya bağlar: giderdeki satır tahakkukun projesini ve MASRAF KODUNU korur (aynı
 * kalemde durur), numarası · tarihi · metni · tutarı faturadan gelir, hesap tipi müşteridir.
 * Fatura okunamazsa tahakkuk OLDUĞU GİBİ kalır — tutarı aynı, gider eksik çıkmaz.
 *
 * Kayıtlar (her biri ölçülerek eklenir):
 * - `tmes` · TMESMSN000715 → TEM2026000000030, PRJ000002748 MV CELESTIAL. Tahakkuk: 710041
 *   SATIŞ FİYAT FARKLARI, 31.07.2026, −197.484,75. Fatura: SAMA'ya "PRICE DIFFERENCE INVOICE -
 *   CORN / MV CELESTIAL" (TMESSO000007476, 17.08.2026, 197.484,75 USD). Aynı numara SAMA'da
 *   alım tarafında da geçiyor (SAMAPO000009199) — sorgu şirketle daraltılır, yalnız satış satırı.
 */
import type { DataverseClient } from "../client"
import { ACCOUNT_TYPE_CUSTOMER } from "../actualExpenseRollup"
import { V2, num, str } from "./core"

const FV = "@OData.Community.Display.V1.FormattedValue"
const RETURNED_NO = 200000000

export const ACCRUAL_INVOICES: ReadonlyArray<{ project: string; accrual: string; company: string; invoice: string }> = [
  { project: "PRJ000002748", accrual: "TMESMSN000715", company: "tmes", invoice: "TEM2026000000030" },
]

export interface AccrualInvoice {
  invoice: string
  date: string | null
  text: string
  amountUsd: number
}

/** İstenen projelerdeki tahakkukların faturaları, tahakkuk numarasıyla. Okunamazsa boş. */
export async function fetchAccrualInvoices(
  client: DataverseClient,
  projids: readonly string[],
): Promise<Map<string, AccrualInvoice>> {
  const out = new Map<string, AccrualInvoice>()
  const wanted = ACCRUAL_INVOICES.filter((l) => projids.includes(l.project))
  if (wanted.length === 0) return out
  const $filter = wanted
    .map((l) => `(mserp_invoiceid eq '${l.invoice}' and mserp_trydataareaid eq '${l.company}')`)
    .join(" or ")
  let lines: Record<string, unknown>[]
  try {
    lines = (await client.listAll<Record<string, unknown>>(V2.invoiceLine, { $filter })).value
  } catch (err) {
    console.warn("[gider] tahakkukun faturası okunamadı; tahakkuk olduğu gibi kalıyor", err)
    return out
  }
  for (const l of wanted) {
    const mine = lines.filter(
      (r) =>
        str(r, "mserp_invoiceid") === l.invoice &&
        str(r, "mserp_trydataareaid").toLowerCase() === l.company &&
        num(r.mserp_side) === 1,
    )
    // Yalnız USD: kur bilgisi fatura satırında yok, uydurulmaz.
    if (mine.length === 0 || mine.some((r) => (str(r, "mserp_currencycode").toUpperCase() || "USD") !== "USD")) continue
    out.set(l.accrual, {
      invoice: l.invoice,
      date: str(mine[0], "mserp_invoicedate") || null,
      text: str(mine[0], "mserp_itemname"),
      amountUsd: mine.reduce((s, r) => s + num(r.mserp_lineamount), 0),
    })
  }
  return out
}

/** Ham gerçekleşen gider satırlarında (`enrichRealized`ten ÖNCE) tahakkukları faturalarıyla
 *  değiştirir. İşaret `enrichRealized`te müşteri kuralıyla kurulur: tutar giderden düşer. */
export function swapAccrualInvoices(
  rows: Record<string, unknown>[],
  invoices: ReadonlyMap<string, AccrualInvoice>,
): Record<string, unknown>[] {
  if (invoices.size === 0) return rows
  return rows.map((r) => {
    const inv = invoices.get(str(r, "mserp_expensenum"))
    if (!inv) return r
    const share = Number(r.mserp_projshare)
    const amount = inv.amountUsd * (Number.isFinite(share) && share > 0 ? share : 1)
    return {
      ...r,
      mserp_expensenum: inv.invoice,
      mserp_documentnum: inv.invoice,
      mserp_transdate: inv.date ?? r.mserp_transdate,
      mserp_description: inv.text || r.mserp_description,
      mserp_accounttype: ACCOUNT_TYPE_CUSTOMER,
      mserp_isreturned: RETURNED_NO,
      [`mserp_isreturned${FV}`]: "No",
      mserp_amountcur: inv.amountUsd,
      mserp_projamountcur: amount,
      mserp_currencycode: "USD",
      mserp_exchratesecond: 1,
    }
  })
}
