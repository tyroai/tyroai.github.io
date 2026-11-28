import { INCLUDED_VOUCHER_LIST, definitionsVersion } from "@/freight/lib/definitions/definitionsState";

/**
 * SABİT GİDERLER'E ELLE EKLENEN FİŞLER — istisna defteri (`tyro_TradeVoucherRule`, tür = Include).
 * Raporun şirket kapsamı DIŞINDAKİ bir şirketin adı geçen fişi rapora girer, satırları defterdeki
 * merkeze yazılır; `excludedVouchers.ts`in tersi.
 *
 * ⚠️ ŞİRKET KAPSAMA ALINMAZ, YALNIZ FİŞ (şirketi kapsama almak geçmiş yıllarının bütün satırlarını
 * sokardı). Merkez fişten gelir; hesap yine katalogda olmak zorunda (`EXPENSE_ACCOUNT_MAP`). Dönem
 * süzgeci aynen geçerli: kayıt yalnız kendi ayında görünür. ⚠️ MCP'de YOK. Gerekçe ve tutar:
 * `docs/features/sabit-giderler.md` › "Ters defterin kayıtları".
 */

export interface IncludedVoucher {
  /** Şirket kodu, küçük harf (`togo`). */
  company: string;
  /** Fiş numarası, ERP'deki yazımıyla. */
  voucher: string;
  /** Satırların yazılacağı raporun merkezi. */
  costCenter: string;
}

export const INCLUDED_VOUCHERS: readonly IncludedVoucher[] = INCLUDED_VOUCHER_LIST;

let built = -1;
const BY_KEY = new Map<string, string>();

/** Fiş başlık sorgusuna eklenecek `or` terimleri (boşsa boş dizi). */
export function includedVoucherClauses(): string[] {
  return INCLUDED_VOUCHERS.map(
    (v) =>
      `(mserp_subledgervoucherdataareaid eq '${v.company}' and ` +
      `mserp_subledgervoucher eq '${v.voucher}')`
  );
}

/** Defterdeki fişse raporun merkezi; değilse `undefined`. Şirket kodu ERP'de
 *  iki yazımla geçebildiği için küçültülerek bakılır. */
export function includedVoucherCostCenter(company: string, voucher: string): string | undefined {
  if (built !== definitionsVersion()) {
    BY_KEY.clear();
    for (const v of INCLUDED_VOUCHERS) BY_KEY.set(`${v.company}|${v.voucher.toUpperCase()}`, v.costCenter);
    built = definitionsVersion();
  }
  return BY_KEY.get(`${company.toLowerCase()}|${voucher.trim().toUpperCase()}`);
}
