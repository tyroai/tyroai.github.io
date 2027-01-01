import type { DataverseClient } from "../client"
import { ACCOUNT_TYPE_CUSTOMER } from "../actualExpenseRollup"
import { V2, num, str } from "./core"

const FV = "@OData.Community.Display.V1.FormattedValue"
const RETURNED_NO = 200000000

export const ACCRUAL_INVOICES: ReadonlyArray<{ project: string; accrual: string; company: string; invoice: string }> = []

export interface AccrualInvoice {
  invoice: string
  date: string | null
  text: string
  amountUsd: number
}

export async function fetchAccrualInvoices(
  client: DataverseClient,
  projids: readonly string[],
): Promise<Map<string, AccrualInvoice>> {
  const out = new Map<string, AccrualInvoice>()
  const wanted = ACCRUAL_INVOICES.filter((l) => projids.includes(l.project))
  if (wanted.length === 0) return out
  const $filter = wanted
    .map((l) => `(mserp_invoiceid eq '${l.invoice}' and mserp_dmodataareaid eq '${l.company}')`)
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
        str(r, "mserp_dmodataareaid").toLowerCase() === l.company &&
        num(r.mserp_side) === 1,
    )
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
