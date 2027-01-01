import { INCLUDED_VOUCHER_LIST, definitionsVersion } from "@/freight/lib/definitions/definitionsState";


export interface IncludedVoucher {
  company: string;
  voucher: string;
  costCenter: string;
}

export const INCLUDED_VOUCHERS: readonly IncludedVoucher[] = INCLUDED_VOUCHER_LIST;

let built = -1;
const BY_KEY = new Map<string, string>();

export function includedVoucherClauses(): string[] {
  return INCLUDED_VOUCHERS.map(
    (v) =>
      `(mserp_subledgervoucherdataareaid eq '${v.company}' and ` +
      `mserp_subledgervoucher eq '${v.voucher}')`
  );
}

export function includedVoucherCostCenter(company: string, voucher: string): string | undefined {
  if (built !== definitionsVersion()) {
    BY_KEY.clear();
    for (const v of INCLUDED_VOUCHERS) BY_KEY.set(`${v.company}|${v.voucher.toUpperCase()}`, v.costCenter);
    built = definitionsVersion();
  }
  return BY_KEY.get(`${company.toLowerCase()}|${voucher.trim().toUpperCase()}`);
}
