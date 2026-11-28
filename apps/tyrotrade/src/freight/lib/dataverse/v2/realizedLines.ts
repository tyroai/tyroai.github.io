/**
 * Gerçekleşen gider entity'si (TRYAIProjRealizedExpenseEntity) → eski
 * zenginleştirilmiş gider satırları ve proje × masraf kodu toplamları.
 *
 * Satırın projeye BAĞI artık ERP'den geliyor: dağıtılan satırın kendisi
 * (aynı fişin dağıtılmamış kardeş satırı artık sızmıyor) ya da satırın kendi
 * proje boyutu; satırın sahibi başka bir gerçek projeyse IsOwner = 0 ve
 * sorguya hiç girmiyor. Birden çok projeye dağıtılan satırda tutar ERP'nin
 * miktar oranıyla bölünüyor (ProjAmountCur); eski zincir tutarın tamamını her
 * projeye yazıyordu.
 *
 * Değişmeyen kurallar `actualExpenseRollup.ts`ten okunur: hariç kodlar ve
 * fişler, taslak fiş, hesap tipi işareti (müşteri yansıtması eksi), iade
 * işareti çevirir, döviz `exchratesecond` ile USD'ye.
 */
import type { DataverseClient } from "../client"
import { getDataverseClient } from "../index"
import {
  ACCOUNT_TYPE_CUSTOMER,
  COST_ACCOUNT_TYPES,
  EXCLUDED_EXPENSE_IDS,
  EXCLUDED_EXPENSE_NUMS,
  fetchActualExpenseRollupForAllProjects,
  isReturnedYes,
  parsePosted,
  type ActualExpenseRollupRow,
  type ProgressCallback,
} from "../actualExpenseRollup"
import { EXCLUDED_ID_EXEMPT_NUMS, returnedSign } from "../expenseExemptions"
import { fetchAccrualInvoices, swapAccrualInvoices } from "./accrualInvoices"
import { dropBilledAccruals } from "./billedAccruals"
import { V2, byProjects, num, str, withLegacyFallback } from "./core"

const FV = "@OData.Community.Display.V1.FormattedValue"

export function fetchRealizedRows(
  client: DataverseClient,
  projids: string[],
  extraFilter?: string,
): Promise<{ value: Record<string, unknown>[] }> {
  const owner = "mserp_isowner eq 1"
  return byProjects(client, V2.realizedExpense, projids, extraFilter ? `${owner} and (${extraFilter})` : owner)
}

/** Gerçekleşen satırlar; projeye bağlanmamış faturası olan tahakkuk faturasıyla
 *  (`accrualInvoices.ts`). İki sorgu paralel. */
async function fetchRealizedWithInvoices(client: DataverseClient, projids: string[]) {
  const [res, invoices] = await Promise.all([fetchRealizedRows(client, projids), fetchAccrualInvoices(client, projids)])
  return swapAccrualInvoices(res.value, invoices)
}

/** Satırın USD tutarını ve işaretini eski kurallarla üretir; kuraldan düşen
 *  satır için `null`. */
export function enrichRealized(r: Record<string, unknown>): Record<string, unknown> | null {
  const expensenum = str(r, "mserp_expensenum")
  const code = str(r, "mserp_expenseid")
  if (EXCLUDED_EXPENSE_NUMS.has(expensenum)) return null
  if (code && EXCLUDED_EXPENSE_IDS.has(code) && !EXCLUDED_ID_EXEMPT_NUMS.has(expensenum)) return null
  if (parsePosted(r.mserp_posted, r[`mserp_posted${FV}`]) === false) return null
  const at = Number(r.mserp_accounttype)
  const accountType = Number.isFinite(at) ? at : null
  const base = accountType === ACCOUNT_TYPE_CUSTOMER ? -1 : accountType !== null && COST_ACCOUNT_TYPES.has(accountType) ? 1 : 0
  if (base === 0) return null
  const sign = returnedSign(base, isReturnedYes(r.mserp_isreturned, r[`mserp_isreturned${FV}`]), str(r, "mserp_projid"))
  const currency = str(r, "mserp_currencycode").toUpperCase() || "USD"
  const rateRaw = Number(r.mserp_exchratesecond)
  const rate = Number.isFinite(rateRaw) ? rateRaw : 1
  const amount = num(r.mserp_projamountcur)
  return {
    mserp_expensenum: expensenum,
    mserp_linenum: r.mserp_linenum,
    mserp_expenseid: code,
    mserp_description: r.mserp_description ?? "",
    mserp_expensename: r.mserp_expensename ?? null,
    mserp_amountcur: amount,
    mserp_projectnum: str(r, "mserp_projid"),
    mserp_defaultdimensiondisplayvalue: str(r, "mserp_dimprojid"),
    mserp_transdate: typeof r.mserp_transdate === "string" && r.mserp_transdate ? r.mserp_transdate : null,
    mserp_documentnum: r.mserp_documentnum ?? null,
    mserp_amountcur_usd: sign * (currency === "USD" ? amount : amount * rate),
    mserp_currencycode: currency,
    mserp_exchratesecond: rate,
    mserp_accounttype: accountType,
    mserp_isreturned: r.mserp_isreturned,
    mserp_projshare: r.mserp_projshare,
  }
}

/** Bir projenin gerçekleşen gider satırları (Sefer Takibi detayı). */
export async function fetchProjectRealizedRowsV2(projectNo: string): Promise<Record<string, unknown>[]> {
  const rows = await fetchRealizedWithInvoices(getDataverseClient(), [projectNo])
  const out: Record<string, unknown>[] = []
  for (const r of rows) {
    const e = enrichRealized(r)
    if (e) out.push(e)
  }
  return dropBilledAccruals(out)
}

/** Kancanın tek isteği: önce yeni entity, düşerse eski zincir (kendi
 *  önbelleğini kendisi yazar). */
export function projectRealizedRows(
  projectNo: string,
  legacy: (projectNo: string) => Promise<Record<string, unknown>[]>,
  remember: (projectNo: string, entry: { rows: Record<string, unknown>[]; fetchedAt: string }) => void,
): Promise<Record<string, unknown>[]> {
  return withLegacyFallback(
    "gerçekleşen gider (proje)",
    async () => {
      const rows = await fetchProjectRealizedRowsV2(projectNo)
      remember(projectNo, { rows, fetchedAt: new Date().toISOString() })
      return rows
    },
    () => legacy(projectNo),
  )
}

/** Proje × masraf kodu toplamı (E.M Bakış gider raporu). */
export async function fetchActualExpenseRollupV2(
  client: DataverseClient,
  projids: string[],
  onProgress?: ProgressCallback,
): Promise<ActualExpenseRollupRow[]> {
  for (const stage of ["inventdimb", "refmap", "dist"] as const) onProgress?.({ stage, status: "done", count: 0 })
  onProgress?.({ stage: "expense-line", status: "running" })
  const rows = await fetchRealizedWithInvoices(client, projids)
  onProgress?.({ stage: "expense-line", status: "done", count: rows.length })
  onProgress?.({ stage: "aggregate", status: "running" })
  const byKey = new Map<string, ActualExpenseRollupRow>()
  const enriched: Record<string, unknown>[] = []
  for (const r of rows) {
    const e = enrichRealized(r)
    if (e) enriched.push(e)
  }
  for (const e of dropBilledAccruals(enriched)) {
    const projectNo = str(e, "mserp_projectnum")
    const expenseId = str(e, "mserp_expenseid")
    if (!projectNo || !expenseId) continue
    const key = `${projectNo}|${expenseId}`
    const prev = byKey.get(key)
    if (prev) {
      prev.totalUsd += num(e.mserp_amountcur_usd)
      prev.rowCount += 1
    } else {
      byKey.set(key, {
        projectNo,
        expenseId,
        expenseNum: str(e, "mserp_expensenum"),
        refExpenseId: null,
        description: str(e, "mserp_description"),
        totalUsd: num(e.mserp_amountcur_usd),
        rowCount: 1,
      })
    }
  }
  const out = [...byKey.values()]
  onProgress?.({ stage: "aggregate", status: "done", count: out.length })
  return out
}

export function fetchActualExpenseRollup(
  client: DataverseClient,
  projids: string[],
  onProgress?: ProgressCallback,
): Promise<ActualExpenseRollupRow[]> {
  return withLegacyFallback(
    "gerçekleşen gider (toplam)",
    () => fetchActualExpenseRollupV2(client, projids, onProgress),
    () => fetchActualExpenseRollupForAllProjects(client, projids, onProgress),
  )
}
