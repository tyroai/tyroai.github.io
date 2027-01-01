import { EXCLUDED_LINES, definitionsVersion } from "@/freight/lib/definitions/definitionsState";


export interface ExcludedVoucherLine {
  company: string;
  voucher: string;
  category: string;
  account?: string;
}

export const ANY_VOUCHER = "*";

export const EXCLUDED_VOUCHER_LINES: readonly ExcludedVoucherLine[] = EXCLUDED_LINES;

function key(company: string, voucher: string, category: string): string {
  return `${company.trim().toLowerCase()}|${voucher.trim().toUpperCase()}|${category}`;
}

let built = -1;
const KEYS = new Set<string>();
const SCOPED: ExcludedVoucherLine[] = [];

export function isExcludedVoucherLine(company: string, voucher: string, category: string, account = ""): boolean {
  if (!voucher) return false;
  if (built !== definitionsVersion()) {
    KEYS.clear();
    SCOPED.length = 0;
    for (const x of EXCLUDED_VOUCHER_LINES) {
      if (x.account?.trim() || x.voucher.trim() === ANY_VOUCHER) SCOPED.push(x);
      else KEYS.add(key(x.company, x.voucher, x.category));
    }
    built = definitionsVersion();
  }
  if (KEYS.has(key(company, voucher, category))) return true;
  const co = company.trim().toLowerCase();
  const v = voucher.trim().toUpperCase();
  return SCOPED.some(
    (x) =>
      x.company.trim().toLowerCase() === co &&
      x.category === category &&
      (x.voucher.trim() === ANY_VOUCHER || x.voucher.trim().toUpperCase() === v) &&
      (!x.account?.trim() || x.account.trim() === account.trim()),
  );
}
