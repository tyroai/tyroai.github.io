import { categoryKey, isDefaultCategory } from "@/freight/data/expenseCategoryLabels";
import type { AccountDef, Definitions } from "./definitionsTable";


export interface ExpenseAccount {
  account: string;
  category: string;
  name: string;
}

export const COMPANY_CODES: string[] = [];
export const COMPANY_CODES_UPPER = new Set<string>();
export const SUBSIDIARY_CENTER: Record<string, string> = {};
export const ENERGY_COMPANIES = new Set<string>();
export const NET_TRANSFER_COMPANIES = new Set<string>();

export const COST_CENTER_LIST: string[] = [];
export const COST_CENTER_SET = new Set<string>();
export const RETIRED_FROM: Record<string, string> = {};
export const CENTER_LABEL_PAIRS: Array<[string, string]> = [];
export const CENTER_PARENT = new Map<string, string>();
export const ENERGY_CENTERS = new Set<string>();
export const ENERGY_CENTER_LABELS = new Set<string>();

export const CATEGORIES: string[] = [];
export const CATEGORY_SET = new Set<string>();
export const MAIN_ACCOUNTS: ExpenseAccount[] = [];
export const SUBSIDIARY_ACCOUNTS: ExpenseAccount[] = [];
export const ACCOUNT_MAP = new Map<string, ExpenseAccount>();
export const ACCOUNT_PREFIXES: string[] = [];
export const ALL_ACCOUNT_PREFIXES: string[] = [];
export const ALL_CATEGORY_KEYS: string[] = [];

export const EXCLUDED_LINES: Array<{ company: string; voucher: string; category: string; account: string }> = [];
export const INCLUDED_VOUCHER_LIST: Array<{ company: string; voucher: string; costCenter: string }> = [];
export const VIRMAN_EXEMPT = new Set<string>();

let version = 0;
let current: Definitions | null = null;
const listeners = new Set<() => void>();

export function definitionsVersion(): number {
  return version;
}

export function currentDefinitions(): Definitions | null {
  return current;
}

export function subscribeDefinitions(fn: () => void): () => void {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

function refill<T>(target: T[], items: readonly T[]): void {
  target.length = 0;
  target.push(...items);
}

function refillSet<T>(target: Set<T>, items: Iterable<T>): void {
  target.clear();
  for (const i of items) target.add(i);
}

function refillRecord(target: Record<string, string>, entries: Array<[string, string]>): void {
  for (const k of Object.keys(target)) delete target[k];
  for (const [k, v] of entries) target[k] = v;
}

const toAccount = (a: AccountDef): ExpenseAccount => ({ account: a.account, category: a.category, name: a.name });

function prefixesOf(accounts: readonly ExpenseAccount[]): string[] {
  const twoSegment = new Set(
    accounts.map((a) => (a.account.includes(".") ? a.account.split(".").slice(0, 2).join(".") : a.account.slice(0, 4))),
  );
  const out: string[] = [];
  for (const p of [...twoSegment].sort()) {
    if (!out.some((kept) => p.startsWith(kept))) out.push(p);
  }
  return out;
}

export function applyDefinitions(d: Definitions): void {

  const companies = [...d.companies].sort((a, b) => a.sort - b.sort);
  const centers = [...d.costCenters].sort((a, b) => a.sort - b.sort);
  const accounts = [...d.accounts].sort((a, b) => a.sort - b.sort);
  const rules = [...d.voucherRules].sort((a, b) => a.sort - b.sort);

  const report = companies.filter((c) => c.inReport).map((c) => c.code);
  refill(COMPANY_CODES, report);
  refillSet(COMPANY_CODES_UPPER, report.map((c) => c.toUpperCase()));
  refillRecord(SUBSIDIARY_CENTER, companies.filter((c) => c.defaultCostCenter).map((c) => [c.code, c.defaultCostCenter]));
  refillSet(ENERGY_COMPANIES, companies.filter((c) => c.energy).map((c) => c.code.toUpperCase()));
  refillSet(NET_TRANSFER_COMPANIES, companies.filter((c) => c.netTransfers).map((c) => c.code.toUpperCase()));

  refill(COST_CENTER_LIST, centers.map((c) => c.raw));
  refillSet(COST_CENTER_SET, COST_CENTER_LIST);
  refillRecord(RETIRED_FROM, centers.filter((c) => c.retiredFrom).map((c) => [c.raw, c.retiredFrom]));
  refill(CENTER_LABEL_PAIRS, centers.filter((c) => c.canonical !== c.raw).map((c) => [c.raw, c.canonical] as [string, string]));
  CENTER_PARENT.clear();
  for (const c of centers) if (c.parent) CENTER_PARENT.set(c.canonical.toUpperCase(), c.parent);
  refillSet(ENERGY_CENTERS, centers.filter((c) => c.energy).map((c) => c.raw));
  refillSet(ENERGY_CENTER_LABELS, centers.filter((c) => c.energy).map((c) => c.canonical.toUpperCase()));

  refill(MAIN_ACCOUNTS, accounts.filter((a) => a.source === "main").map(toAccount));
  refill(SUBSIDIARY_ACCOUNTS, accounts.filter((a) => a.source === "subsidiary").map(toAccount));
  const all = [...MAIN_ACCOUNTS, ...SUBSIDIARY_ACCOUNTS];
  ACCOUNT_MAP.clear();
  for (const a of all) ACCOUNT_MAP.set(a.account, a);
  const scoped = all.filter((a) => isDefaultCategory(a.category));
  refill(ACCOUNT_PREFIXES, prefixesOf(scoped));
  refill(ALL_ACCOUNT_PREFIXES, prefixesOf(all));
  refill(CATEGORIES, [...new Set(scoped.map((a) => a.category))].sort());
  refillSet(CATEGORY_SET, CATEGORIES);
  refill(ALL_CATEGORY_KEYS, [...new Set(all.map((a) => categoryKey(a.category)))].sort());

  refill(EXCLUDED_LINES, rules.filter((r) => r.type === "exclude").map(({ company, voucher, category, account }) => ({ company, voucher, category, account })));
  refill(INCLUDED_VOUCHER_LIST, rules.filter((r) => r.type === "include").map(({ company, voucher, costCenter }) => ({ company, voucher, costCenter })));
  refillSet(VIRMAN_EXEMPT, rules.filter((r) => r.type === "virmanExempt").map((r) => r.voucher.trim().toUpperCase()));

  current = d;
  version += 1;
  for (const fn of listeners) fn();
}
