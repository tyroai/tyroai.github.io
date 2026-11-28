import type { AccountDef, Definitions } from "./definitionsTable";

/**
 * Tanımların bellekteki hali. Kaplar (dizi, küme, harita) modül yüklenirken BOŞ yaratılır ve
 * `applyDefinitions` onları YERİNDE doldurur: eski sabit adları (`REPORT_COMPANIES`,
 * `EXPENSE_ACCOUNT_MAP`…) bu kapların kendisi olarak dışa açıldığı için onlarca kullanım yeri
 * değişmedi. Kural: bu kaplardan TÜRETİLEN bir şey modül yüklenirken hesaplanmaz (o an boşturlar);
 * türev gerekiyorsa burada doldurulur ya da `definitionsVersion()` ile önbelleklenir.
 *
 * Uygulama kabuğu tanımlar yüklenmeden açılmaz (`useDefinitionsStatus`, App kapısı).
 */

export interface ExpenseAccount {
  account: string;
  category: string;
  name: string;
}

export const COMPANY_CODES: string[] = [];
export const COMPANY_CODES_UPPER = new Set<string>();
export const SUBSIDIARY_CENTER: Record<string, string> = {};
/** Yalnız tyroEnergy'nin şirketleri, BÜYÜK harfle (satırdaki `companyCode` gibi). */
export const ENERGY_COMPANIES = new Set<string>();

export const COST_CENTER_LIST: string[] = [];
export const COST_CENTER_SET = new Set<string>();
export const RETIRED_FROM: Record<string, string> = {};
/** Ham ad → ekrandaki ad; yalnız ikisi FARKLIYSA. */
export const CENTER_LABEL_PAIRS: Array<[string, string]> = [];
/** Ekrandaki ad → üst grup. */
export const CENTER_PARENT = new Map<string, string>();
/** tyroEnergy'nin Sabit Giderler'i yalnız bu ERP merkezlerini gösterir (`tyro_energysection`). */
export const ENERGY_CENTERS = new Set<string>();

export const CATEGORIES: string[] = [];
export const CATEGORY_SET = new Set<string>();
export const MAIN_ACCOUNTS: ExpenseAccount[] = [];
export const SUBSIDIARY_ACCOUNTS: ExpenseAccount[] = [];
export const ACCOUNT_MAP = new Map<string, ExpenseAccount>();
export const ACCOUNT_PREFIXES: string[] = [];

export const EXCLUDED_LINES: Array<{ company: string; voucher: string; category: string }> = [];
export const INCLUDED_VOUCHER_LIST: Array<{ company: string; voucher: string; costCenter: string }> = [];
export const VIRMAN_EXEMPT = new Set<string>();

let version = 0;
let current: Definitions | null = null;
const listeners = new Set<() => void>();

/** Her yüklemede artar: türev önbellekleri bununla tazelenir, `useAccess` yeniden hesaplanır. */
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

/**
 * Sunucu tarafı `startswith` süzgeci için en kısa ön-ek kümesi: iki segment ("770.231"), noktasız
 * iştirak kodlarında dört hane ("4100"); bir başkasının kapsadığı ön-ek atılır.
 */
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

/**
 * Kapları doldurur. DOĞRULAMAZ: çağıran önce `applyCheckedDefinitions` (definitionsTable) üzerinden
 * gelir — doğrulama kodu giriş paketine girmesin diye ayrı modülde.
 */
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

  refill(COST_CENTER_LIST, centers.map((c) => c.raw));
  refillSet(COST_CENTER_SET, COST_CENTER_LIST);
  refillRecord(RETIRED_FROM, centers.filter((c) => c.retiredFrom).map((c) => [c.raw, c.retiredFrom]));
  refill(CENTER_LABEL_PAIRS, centers.filter((c) => c.canonical !== c.raw).map((c) => [c.raw, c.canonical] as [string, string]));
  CENTER_PARENT.clear();
  for (const c of centers) if (c.parent) CENTER_PARENT.set(c.canonical.toUpperCase(), c.parent);
  refillSet(ENERGY_CENTERS, centers.filter((c) => c.energy).map((c) => c.raw));

  refill(MAIN_ACCOUNTS, accounts.filter((a) => a.source === "main").map(toAccount));
  refill(SUBSIDIARY_ACCOUNTS, accounts.filter((a) => a.source === "subsidiary").map(toAccount));
  const all = [...MAIN_ACCOUNTS, ...SUBSIDIARY_ACCOUNTS];
  ACCOUNT_MAP.clear();
  for (const a of all) ACCOUNT_MAP.set(a.account, a);
  refill(ACCOUNT_PREFIXES, prefixesOf(all));
  refill(CATEGORIES, [...new Set(all.map((a) => a.category))].sort());
  refillSet(CATEGORY_SET, CATEGORIES);

  refill(EXCLUDED_LINES, rules.filter((r) => r.type === "exclude").map(({ company, voucher, category }) => ({ company, voucher, category })));
  refill(INCLUDED_VOUCHER_LIST, rules.filter((r) => r.type === "include").map(({ company, voucher, costCenter }) => ({ company, voucher, costCenter })));
  refillSet(VIRMAN_EXEMPT, rules.filter((r) => r.type === "virmanExempt").map((r) => r.voucher.trim().toUpperCase()));

  current = d;
  version += 1;
  for (const fn of listeners) fn();
}
