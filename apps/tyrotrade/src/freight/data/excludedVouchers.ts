import { EXCLUDED_LINES, definitionsVersion } from "@/freight/lib/definitions/definitionsState";

/**
 * SABİT GİDERLER'DEN ELLE ÇIKARILAN FİŞ SATIRLARI — istisna defteri (`tyro_TradeVoucherRule`,
 * tür = Exclude). Adı geçen fişin adı geçen KATEGORİDEKİ satırları raporun hiçbir yerine girmez
 * (Gerçekleşen, fark, KPI, sunum, Excel, bildirimler, haftalık posta); süzgeç `fixedCosts.ts`in
 * satır üretimindeki TEK noktada.
 *
 * ⚠️ DEFTERDİR, KURAL DEĞİL: her satır bir kişinin isteğiyle ve ölçülmüş tutarıyla girer. Anahtar
 * ŞİRKET + FİŞ + KATEGORİ (kategori ERP'nin ham yazımı). Kalıcıdır, elle kaldırılır. İsteyen, tutar
 * ve gerekçe `docs/features/sabit-giderler.md` › "Defterin kayıtları"; aynı defter `tyro-finance-mcp`de
 * de var (iki taraf birlikte değişir).
 */

export interface ExcludedVoucherLine {
  /** Şirket kodu, küçük harf (`sama`). */
  company: string;
  /** Fiş numarası, ERP'deki yazımıyla. */
  voucher: string;
  /** Hangi kategorideki satırları düşer — ERP'nin ham yazımı. */
  category: string;
}

export const EXCLUDED_VOUCHER_LINES: readonly ExcludedVoucherLine[] = EXCLUDED_LINES;

function key(company: string, voucher: string, category: string): string {
  return `${company.trim().toLowerCase()}|${voucher.trim().toUpperCase()}|${category}`;
}

let built = -1;
const KEYS = new Set<string>();

/** Bu satır istisna defterinde mi? Şirket kodu iki yazımla geliyor
 *  (`sama` / `SAMA`, bkz. `SUBSIDIARY_COST_CENTER`), karşılaştırma küçük harfle. */
export function isExcludedVoucherLine(company: string, voucher: string, category: string): boolean {
  if (!voucher) return false;
  if (built !== definitionsVersion()) {
    KEYS.clear();
    for (const x of EXCLUDED_VOUCHER_LINES) KEYS.add(key(x.company, x.voucher, x.category));
    built = definitionsVersion();
  }
  return KEYS.has(key(company, voucher, category));
}
