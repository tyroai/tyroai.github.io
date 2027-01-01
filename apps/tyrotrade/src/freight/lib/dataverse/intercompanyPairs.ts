
export interface InvoiceSide {
  entitySet: string;
  projField: string;
  idField: string;
  nameField: string;
}

export const SALES_SIDE: InvoiceSide = {
  entitySet: "mserp_tryaicustinvoicetransentities",
  projField: "mserp_etgtryprojid",
  idField: "mserp_salesid",
  nameField: "mserp_salesname",
};

export const PURCHASE_SIDE: InvoiceSide = {
  entitySet: "mserp_tryaivendinvoicetransentities",
  projField: "mserp_purchtable_etgtryprojid",
  idField: "mserp_purchid",
  nameField: "mserp_purchtable_purchname",
};

export const INTERCOMPANY_PURCHASE_EXCEPTIONS: ReadonlySet<string> = new Set([])

export const PURCHASE_IC_FILTER =
  "(mserp_intercompanyinventtransid eq null or mserp_intercompanyinventtransid eq ''" +
  [...INTERCOMPANY_PURCHASE_EXCEPTIONS].map((id) => ` or mserp_purchid eq '${id}'`).join("") +
  ")";

export const IC_FLAGGED_FILTER =
  "(mserp_intercompanyinventtransid ne null and mserp_intercompanyinventtransid ne '')";

import { GROUP_COMPANY_STEMS } from "@/lib/fixtures/world";

const FOLD: Record<string, string> = {
  İ: "I", ı: "I", Ş: "S", ş: "S", Ğ: "G", ğ: "G",
  Ü: "U", ü: "U", Ö: "O", ö: "O", Ç: "C", ç: "C",
};

export function normalizeCompanyName(name: unknown): string {
  return String(name ?? "")
    .replace(/[İıŞşĞğÜüÖöÇç]/g, (c) => FOLD[c])
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, "");
}

export function isGroupCompanyName(name: unknown): boolean {
  const n = normalizeCompanyName(name);
  return n.length > 0 && GROUP_COMPANY_STEMS.some((s) => n.startsWith(s));
}

export function orderPairKey(projid: unknown, currency: unknown, amount: number): string {
  const p = String(projid ?? "").trim();
  const c = String(currency ?? "").trim().toUpperCase();
  return `${p}|${c}|${Math.round(amount * 100)}`;
}

type Row = Record<string, unknown>;

interface OrderTotal {
  projid: unknown;
  currency: unknown;
  name: unknown;
  total: number;
}

function orderTotals(rows: readonly Row[], side: InvoiceSide, amountField: string) {
  const byId = new Map<string, OrderTotal>();
  for (const r of rows) {
    const id = String(r[side.idField] ?? "");
    if (!id) continue;
    const amount = Number(r[amountField]) || 0;
    const cur = byId.get(id);
    if (cur) cur.total += amount;
    else
      byId.set(id, {
        projid: r[side.projField],
        currency: r.mserp_currencycode,
        name: r[side.nameField],
        total: amount,
      });
  }
  return byId;
}

export function flaggedOrderKeys(
  rows: readonly Row[],
  side: InvoiceSide,
  skipProjids: readonly string[] = [],
  amountField = "total"
): Set<string> {
  const skip = new Set(skipProjids);
  const keys = new Set<string>();
  for (const [id, o] of orderTotals(rows, side, amountField)) {
    if (skip.has(String(o.projid ?? "").trim()) || INTERCOMPANY_PURCHASE_EXCEPTIONS.has(id)) continue;
    keys.add(orderPairKey(o.projid, o.currency, o.total));
  }
  return keys;
}

export function internalHalfOrderIds(
  rows: readonly Row[],
  side: InvoiceSide,
  flaggedOpposite: ReadonlySet<string>,
  amountField = "total"
): Set<string> {
  const ids = new Set<string>();
  if (flaggedOpposite.size === 0) return ids;
  for (const [id, o] of orderTotals(rows, side, amountField)) {
    if (o.total === 0 || !isGroupCompanyName(o.name) || INTERCOMPANY_PURCHASE_EXCEPTIONS.has(id)) continue;
    if (flaggedOpposite.has(orderPairKey(o.projid, o.currency, o.total))) ids.add(id);
  }
  return ids;
}

export function rollUpByProject(
  rows: readonly Row[],
  side: InvoiceSide,
  skip: ReadonlySet<string>,
  withQty: boolean
): Row[] {
  const rolled = new Map<string, Row>();
  for (const r of rows) {
    if (skip.has(String(r[side.idField] ?? ""))) continue;
    const projid = String(r[side.projField] ?? "");
    if (!projid) continue;
    const currency = String(r.mserp_currencycode ?? "");
    const key = `${projid}::${currency}`;
    const acc =
      rolled.get(key) ??
      ({ [side.projField]: projid, mserp_currencycode: currency, total: 0, cnt: 0, ...(withQty ? { qty: 0 } : {}) } as Row);
    acc.total = (acc.total as number) + (Number(r.total) || 0);
    acc.cnt = (acc.cnt as number) + (Number(r.cnt) || 0);
    if (withQty) acc.qty = (acc.qty as number) + (Number(r.qty) || 0);
    rolled.set(key, acc);
  }
  return [...rolled.values()];
}
