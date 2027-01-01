import { getDataverseClient } from "@/freight/lib/dataverse"
import type { DataverseClient } from "@/freight/lib/dataverse/client"
import {
  ALL_EXPENSE_ACCOUNT_PREFIXES,
  EXPENSE_ACCOUNT_MAP,
  EXPENSE_ACCOUNT_PREFIXES,
} from "@/freight/data/expenseAccounts"
import { categoryKey, isDefaultCategory, isRestrictedCategory } from "@/freight/data/expenseCategoryLabels"
import { SUBSIDIARY_COST_CENTER } from "@/freight/data/subsidiaryAccounts"
import { isExcludedVoucherLine } from "@/freight/data/excludedVouchers"
import { INCLUDED_VOUCHERS, includedVoucherCostCenter } from "@/freight/data/includedVouchers"
import { isRetiredCostCenter } from "../costCenters"
import { excludesByText, fetchPrepaidTransferIds } from "../transactionTextRule"
import { fetchOffLayerVouchers, layerKey } from "../postingLayer"
import {
  REPORT_COMPANIES,
  REPORT_COST_CENTERS,
  dayDiff,
  monthSlices,
  type DateBasis,
  type FetchProgress,
  type FixedCostRow,
  type FixedCostsResult,
} from "../fixedCosts"
import { V2 } from "./entities"
import { dvViaApi } from "@/lib/dvTransport"

interface LineRow {
  mserp_company?: string
  mserp_companyname?: string
  mserp_mainaccountid?: string
  mserp_voucher?: string
  mserp_transactiontext?: string
  mserp_documentdate?: string | null
  mserp_accountingdate?: string | null
  mserp_vouchercreateddatetime?: string | null
  mserp_vouchercreatedby?: string | null
  mserp_costcenter?: string | null
  mserp_partyname?: string | null
  mserp_partycode?: string | null
  mserp_reportingcurrencyamount?: number | null
  mserp_generaljournalentry_bigint?: number | string
}

const SELECT = [
  "mserp_company",
  "mserp_companyname",
  "mserp_mainaccountid",
  "mserp_voucher",
  "mserp_transactiontext",
  "mserp_documentdate",
  "mserp_accountingdate",
  "mserp_vouchercreateddatetime",
  "mserp_vouchercreatedby",
  "mserp_costcenter",
  "mserp_partyname",
  "mserp_partycode",
  "mserp_reportingcurrencyamount",
  "mserp_generaljournalentry_bigint",
].join(",")

const companiesFilter = () => "(" + REPORT_COMPANIES.map((c) => `mserp_company eq '${c}'`).join(" or ") + ")"

function includedFilter(): string | null {
  const inReport = new Set(REPORT_COMPANIES.map((c) => c.toLowerCase()))
  const extra = INCLUDED_VOUCHERS.filter((v) => !inReport.has(v.company.toLowerCase()))
  if (!extra.length) return null
  return "(" + extra.map((v) => `(mserp_company eq '${v.company}' and mserp_voucher eq '${v.voucher}')`).join(" or ") + ")"
}

export type CategoryScope = "default" | "all" | "open"

const accountsFilter = (scope: CategoryScope) =>
  "(" +
  (scope === "default" ? EXPENSE_ACCOUNT_PREFIXES : ALL_EXPENSE_ACCOUNT_PREFIXES)
    .map((p) => `startswith(mserp_mainaccountid,'${p}')`)
    .join(" or ") +
  ")"


function dateFilter(from: string, to: string, basis: DateBasis): string {
  const lo = `${from}T00:00:00Z`
  const hi = `${to}T23:59:59Z`
  return basis === "created"
    ? `(mserp_vouchercreateddatetime ge ${lo} and mserp_vouchercreateddatetime le ${hi})`
    : `((mserp_documentdate ge ${lo} and mserp_documentdate le ${hi}) or ` +
        `(mserp_documentdate eq null and mserp_accountingdate ge ${lo} and mserp_accountingdate le ${hi}))`
}

const DAY_MS = 86_400_000
const isoDay = (ms: number) => new Date(ms).toISOString().slice(0, 10)

export function splitRange(from: string, to: string): [[string, string], [string, string]] | null {
  const a = Date.parse(`${from}T00:00:00Z`)
  const b = Date.parse(`${to}T00:00:00Z`)
  const days = Math.round((b - a) / DAY_MS)
  if (!(days >= 1)) return null
  const mid = a + Math.floor(days / 2) * DAY_MS
  return [[from, isoDay(mid)], [isoDay(mid + DAY_MS), to]]
}

export function chunkRange(from: string, to: string, days: number): Array<{ from: string; to: string }> {
  const out: Array<{ from: string; to: string }> = []
  let a = Date.parse(`${from}T00:00:00Z`)
  const end = Date.parse(`${to}T00:00:00Z`)
  while (a <= end) {
    const b = Math.min(a + (days - 1) * DAY_MS, end)
    out.push({ from: isoDay(a), to: isoDay(b) })
    a = b + DAY_MS
  }
  return out
}

const FIXED_COST_CHUNK_DAYS = 5
const TYPICAL_SLICE_MS = 8000
async function fetchScoped(
  client: DataverseClient,
  from: string,
  to: string,
  basis: DateBasis,
  scope: string,
  categories: CategoryScope,
): Promise<LineRow[]> {
  try {
    const res = await client.listAll<LineRow>(V2.fixedCostLine, {
      $select: SELECT,
      $filter: `${dateFilter(from, to, basis)} and ${scope} and ${accountsFilter(categories)}`,
    })
    return res.value
  } catch (err) {
    const halves = (err as { status?: number })?.status === 504 ? splitRange(from, to) : null
    if (!halves) throw err
    const [left, right] = await Promise.all(
      halves.map(([f, t]) => fetchScoped(client, f, t, basis, scope, categories)),
    )
    return [...left, ...right]
  }
}

async function fetchSlice(
  client: DataverseClient,
  from: string,
  to: string,
  basis: DateBasis,
  categories: CategoryScope,
): Promise<LineRow[]> {
  const included = includedFilter()
  const [main, extra] = await Promise.all([
    fetchScoped(client, from, to, basis, companiesFilter(), categories),
    included ? fetchScoped(client, from, to, basis, included, categories) : Promise.resolve([]),
  ])
  return extra.length ? [...main, ...extra] : main
}

function centerOf(line: LineRow): string {
  const company = line.mserp_company ?? ""
  return (
    includedVoucherCostCenter(company, line.mserp_voucher ?? "") ??
    SUBSIDIARY_COST_CENTER[company.toLowerCase()] ??
    line.mserp_costcenter ??
    ""
  )
}

function toRow(line: LineRow, prepaid: ReadonlySet<string>, categories: CategoryScope): FixedCostRow | null {
  const account = line.mserp_mainaccountid ?? ""
  const meta = EXPENSE_ACCOUNT_MAP.get(account)
  if (!meta) return null
  if (categories === "default" && !isDefaultCategory(meta.category)) return null
  if (categories === "open" && isRestrictedCategory(meta.category)) return null
  const company = line.mserp_company ?? ""
  const voucher = line.mserp_voucher ?? ""
  const text = line.mserp_transactiontext ?? ""
  const headerId = String(line.mserp_generaljournalentry_bigint ?? "")
  if (excludesByText(text, voucher, prepaid.has(headerId), meta.category, company)) return null
  if (isExcludedVoucherLine(company, voucher, meta.category, account)) return null
  const costCenter = centerOf(line)
  if (!REPORT_COST_CENTERS.has(costCenter)) return null
  const invoiceDate = (line.mserp_documentdate || line.mserp_accountingdate || "").slice(0, 10)
  if (isRetiredCostCenter(costCenter, invoiceDate)) return null
  const createdDate = (line.mserp_vouchercreateddatetime || "").slice(0, 10)
  const companyCode = company.toUpperCase()
  return {
    companyCode,
    companyName: line.mserp_companyname || companyCode,
    account,
    category: categoryKey(meta.category),
    accountName: meta.name,
    voucher,
    description: text,
    invoiceDate,
    createdDate,
    dayDiff: dayDiff(invoiceDate, createdDate),
    createdBy: line.mserp_vouchercreatedby ?? "",
    costCenter,
    party: line.mserp_partyname || line.mserp_partycode || "",
    amountUsd: Number(line.mserp_reportingcurrencyamount ?? 0),
  }
}

export async function fetchFixedCostsV2(
  from: string,
  to: string,
  onProgress?: (p: FetchProgress) => void,
  basis: DateBasis = "invoice",
  categories: CategoryScope = "default",
): Promise<FixedCostsResult> {
  const client = getDataverseClient()
  const slices = dvViaApi()
    ? monthSlices(from, to).flatMap((s) => chunkRange(s.from, s.to, FIXED_COST_CHUNK_DAYS))
    : monthSlices(from, to)
  const lines: LineRow[] = []
  let done = 0
  const vouchers = () => new Set(lines.map((l) => String(l.mserp_generaljournalentry_bigint ?? ""))).size
  let shown = 0
  const report = (ratio: number, phase: FetchProgress["phase"], rows: number) => {
    shown = Math.max(shown, Math.min(1, ratio))
    onProgress?.({ ratio: shown, rows, phase, slicesDone: done, sliceCount: slices.length, scannedVouchers: vouchers() })
  }
  let since = Date.now()
  let phaseNow: FetchProgress["phase"] = "scan"
  let floor = 0
  let span = 0.9
  const ticker = setInterval(() => {
    const est = 1 - Math.exp(-(Date.now() - since) / TYPICAL_SLICE_MS)
    const ratio = phaseNow === "scan" ? ((done + 0.9 * est) / Math.max(1, slices.length)) * span : floor + span * 0.9 * est
    report(ratio, phaseNow, lines.length)
  }, 250)
  report(0, "scan", 0)
  const queue = [...slices]
  const worker = async () => {
    for (let s = queue.shift(); s; s = queue.shift()) {
      lines.push(...(await fetchSlice(client, s.from, s.to, basis, categories)))
      done += 1
      since = Date.now()
      report((done / Math.max(1, slices.length)) * 0.9, "scan", lines.length)
    }
  }
  try {
    await Promise.all(Array.from({ length: Math.min(4, slices.length) }, worker))
  } catch (err) {
    clearInterval(ticker)
    throw err
  }
  since = Date.now()
  floor = 0.9
  span = 0.09
  phaseNow = "finalize"

  const scoped = lines.filter((l) => REPORT_COST_CENTERS.has(centerOf(l)))
  const prepaid = await fetchPrepaidTransferIds(
    client,
    scoped.map((l) => ({
      mserp_generaljournalentry_bigint: l.mserp_generaljournalentry_bigint,
      mserp_ledgeraccount: l.mserp_mainaccountid ?? "",
      mserp_text: l.mserp_transactiontext ?? "",
    })),
    { has: () => true },
  ).catch((err) => {
    clearInterval(ticker)
    throw err
  })
  const kept = scoped.map((l) => toRow(l, prepaid, categories)).filter((r): r is FixedCostRow => r !== null)
  const offLayer = await fetchOffLayerVouchers(client, kept).finally(() => clearInterval(ticker))
  const rows = kept.filter((r) => !offLayer.has(layerKey(r.companyCode, r.voucher)))
  rows.sort(
    (a, b) =>
      a.category.localeCompare(b.category, "tr") ||
      a.companyName.localeCompare(b.companyName, "tr") ||
      a.voucher.localeCompare(b.voucher, "tr"),
  )
  report(1, "finalize", rows.length)
  return { rows, scannedVouchers: vouchers(), fetchedAt: Date.now() }
}

type Inflight = { promise: Promise<FixedCostsResult>; listeners: Set<(p: FetchProgress) => void>; last?: FetchProgress }
const inflight = new Map<string, Inflight>()

export function fetchFixedCosts(
  from: string,
  to: string,
  onProgress?: (p: FetchProgress) => void,
  basis: DateBasis = "invoice",
  opts?: { skipParties?: boolean; categories?: CategoryScope },
): Promise<FixedCostsResult> {
  const categories = opts?.categories ?? "default"
  const key = `${from}..${to}..${basis}..${categories}`
  let entry = inflight.get(key)
  if (!entry) {
    const created = { listeners: new Set() } as unknown as Inflight
    created.promise = fetchFixedCostsV2(from, to, (p) => {
      created.last = p
      created.listeners.forEach((fn) => fn(p))
    }, basis, categories).finally(() => inflight.delete(key))
    inflight.set(key, created)
    entry = created
  }
  if (onProgress) {
    entry.listeners.add(onProgress)
    if (entry.last) onProgress(entry.last)
  }
  return entry.promise
}
