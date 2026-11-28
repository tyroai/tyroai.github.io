/**
 * Fatura satırı entity'si (TRYAIProjInvoiceLineEntity) → eski satış ve alım
 * fatura satırları. Satış ve alım TEK entity'de (Side 1/2); sipariş başlığından
 * finansman (IsFinancing) ve grup içi (IsIntercompany) işaretli gelir.
 *
 * Kurallar değişmedi, yalnız girdisi değişti: grup içi satır düşer (satışta
 * istisna projeleri hariç), finansman siparişi düşer (istisna siparişleri
 * hariç), grup içi transferin
 * işaretsiz yarısı `intercompanyPairs.ts`in fonksiyonlarıyla bulunur.
 */
import type { DataverseClient } from "../client"
import { PURCHASE_COLUMNS, SALES_COLUMNS } from "../columnOrder"
import {
  INTERCOMPANY_PURCHASE_EXCEPTIONS,
  PURCHASE_SIDE,
  SALES_SIDE,
  flaggedOrderKeys,
  internalHalfOrderIds,
  rollUpByProject,
  type InvoiceSide,
} from "../intercompanyPairs"
import { FINANCING_ORDER_EXCEPTIONS } from "../financingOrders"
import { INTERCOMPANY_SALES_EXCEPTIONS } from "../refreshAll"
import { V2, byProjects, num, pick, str } from "./core"

export async function fetchInvoiceLines(
  client: DataverseClient,
  projids: string[],
): Promise<Record<string, unknown>[]> {
  const res = await byProjects(client, V2.invoiceLine, projids)
  return res.value
}

const SALES_RENAME: Readonly<Record<string, string>> = {
  mserp_etgtryprojid: "mserp_projid",
  mserp_etgtraderid: "mserp_ordertraderid",
  mserp_salesid: "mserp_orderid",
  mserp_salesname: "mserp_ordername",
  mserp_name: "mserp_itemname",
  mserp_salesprice: "mserp_price",
}

const PURCHASE_RENAME: Readonly<Record<string, string>> = {
  mserp_purchtable_etgtryprojid: "mserp_projid",
  mserp_purchid: "mserp_orderid",
  mserp_purchtable_etgtraderid: "mserp_ordertraderid",
  mserp_purchtable_etgmaintraderid: "mserp_ordermaintraderid",
  mserp_purchtable_purchname: "mserp_ordername",
  mserp_name: "mserp_itemname",
  mserp_purchprice: "mserp_price",
}

const isSales = (l: Record<string, unknown>) => num(l.mserp_side) === 1
/** Eski filtrelerin tanımı (`NON_INTERCOMPANY_FILTER` / `IC_FLAGGED_FILTER`):
 *  grup içi satır, satırın kendi grup içi hareket kimliği dolu olandır. */
const isIntercompany = (l: Record<string, unknown>) => str(l, "mserp_intercompanyinventtransid") !== ""
/** Finansman siparişi düşer — `FINANCING_ORDER_EXCEPTIONS`teki siparişler hariç
 *  (işaretli ama gerçek geri alış / yeniden satış, bkz. `financingOrders.ts`). */
const isFinancing = (l: Record<string, unknown>) =>
  num(l.mserp_isfinancing) === 1 && !FINANCING_ORDER_EXCEPTIONS.has(str(l, "mserp_orderid"))

/** Grup içi satır yine de sayılır mı: satışta proje istisnası
 *  (`INTERCOMPANY_SALES_EXCEPTIONS`), alışta sipariş istisnası
 *  (`INTERCOMPANY_PURCHASE_EXCEPTIONS`). */
const keepIntercompany = (l: Record<string, unknown>, wantSales: boolean) =>
  wantSales
    ? INTERCOMPANY_SALES_EXCEPTIONS.includes(str(l, "mserp_projid"))
    : INTERCOMPANY_PURCHASE_EXCEPTIONS.has(str(l, "mserp_orderid"))

function toLegacy(l: Record<string, unknown>): Record<string, unknown> {
  const sales = isSales(l)
  const row = sales ? pick(l, SALES_COLUMNS, SALES_RENAME) : pick(l, PURCHASE_COLUMNS, PURCHASE_RENAME)
  row.mserp_intercompanyinventtransid = l.mserp_intercompanyinventtransid ?? null
  row.mserp_itemname = l.mserp_itemname ?? null
  return row
}

export interface InvoiceSideRows {
  /** Gerçekleşen sayılan satırlar (eski biçim). */
  rows: Record<string, unknown>[]
  /** Finansman siparişleri (eski `financing*Ids` önbelleğinin içeriği). */
  financingIds: string[]
}

/**
 * Bir tarafın gerçekleşen satırları. Karşı tarafın İŞARETLİ siparişleri
 * transferin işaretsiz yarısını bulmak için kullanılır.
 */
export function realizedSide(
  lines: Record<string, unknown>[],
  side: "sales" | "purchase",
): InvoiceSideRows {
  const wantSales = side === "sales"
  const sideOf: InvoiceSide = wantSales ? SALES_SIDE : PURCHASE_SIDE
  const opposite: InvoiceSide = wantSales ? PURCHASE_SIDE : SALES_SIDE
  const exceptions = new Set(INTERCOMPANY_SALES_EXCEPTIONS)

  const own = lines.filter((l) => isSales(l) === wantSales)
  const flaggedOpposite = flaggedOrderKeys(
    lines.filter((l) => isSales(l) !== wantSales && isIntercompany(l)).map(toLegacy),
    opposite,
    wantSales ? [] : [...exceptions],
    "mserp_lineamount",
  )
  const financingIds = [...new Set(own.filter(isFinancing).map((l) => str(l, "mserp_orderid")))].filter(Boolean)
  const kept = own
    .filter((l) => !isFinancing(l))
    .filter((l) => !isIntercompany(l) || keepIntercompany(l, wantSales))
    .map(toLegacy)
  const internal = internalHalfOrderIds(kept, sideOf, flaggedOpposite, "mserp_lineamount")
  return {
    rows: kept.filter((r) => !internal.has(str(r, sideOf.idField))),
    financingIds,
  }
}

/** `salesAggregateByProject` / `purchaseAggregateByProject` önbelleklerinin
 *  biçimi: (proje, para birimi) başına toplam, adet ve (satışta) miktar. */
export function realizedAggregate(
  sideRows: Record<string, unknown>[],
  side: "sales" | "purchase",
): Record<string, unknown>[] {
  const s = side === "sales" ? SALES_SIDE : PURCHASE_SIDE
  const groups = new Map<string, Record<string, unknown>>()
  for (const r of sideRows) {
    const key = `${str(r, s.projField)}|${str(r, "mserp_currencycode")}|${str(r, s.idField)}`
    const g =
      groups.get(key) ??
      { [s.projField]: r[s.projField], mserp_currencycode: r.mserp_currencycode, [s.idField]: r[s.idField], [s.nameField]: r[s.nameField], total: 0, qty: 0, cnt: 0 }
    g.total = num(g.total) + num(r.mserp_lineamount)
    g.qty = num(g.qty) + num(r.mserp_qty)
    g.cnt = num(g.cnt) + 1
    groups.set(key, g)
  }
  return rollUpByProject([...groups.values()], s, new Set(), side === "sales")
}
