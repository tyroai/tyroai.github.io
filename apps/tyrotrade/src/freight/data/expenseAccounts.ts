/**
 * Gider hesapları kataloğu — hesap no → (kategori, hesap adı). Katalog kodda değil, TYRO'daki
 * `tyro_TradeExpenseAccount` tablosunda (Türkiye hesap planı + iştiraklerin ayrı planı, `tyro_Source`).
 *
 * NEDEN KATALOG: kategori (`ETGLedgerCategoryId`) D365 F&O'daki MainAccount tablosunda TYRO'ye özel
 * bir alandır ve Dataverse'e açılan sanal entity'de (`mserp_mainaccountbientity`) YOKTUR; katalog
 * ARBUTUS (D365FO genericendpoint) üzerinden okunup dondurulmuştur. Hesap planına bu kategorilerden
 * yeni bir hesap eklenirse katalog yenilenmeden rapora GİRMEZ. Ayrıntı: `docs/features/sabit-giderler.md`.
 */
import {
  ACCOUNT_MAP,
  ACCOUNT_PREFIXES,
  CATEGORIES,
  MAIN_ACCOUNTS,
  type ExpenseAccount,
} from "@/freight/lib/definitions/definitionsState";

export type { ExpenseAccount };

/** Raporun kapsadığı kategoriler (hesapların kategorilerinden, sıralı; Power BI "FİŞ HAREKETLERİ" ve
 *  tyro-finance-mcp `ledger_report_categories` ile aynı dört kategori). */
export const EXPENSE_CATEGORIES: readonly string[] = CATEGORIES;

/** Türkiye hesap planındaki katalog (iştirak hesapları `SUBSIDIARY_EXPENSE_ACCOUNTS`). */
export const EXPENSE_ACCOUNTS: readonly ExpenseAccount[] = MAIN_ACCOUNTS;

/**
 * Katalog + İŞTİRAKLERİN AYRI HESAP PLANI tek haritada: satır üretimi tek yerde `get(account)` sorar.
 * SAMA/MFZC yedi haneli düz kodlar kullanıyor (`4100501`), Türk planı değil.
 */
export const EXPENSE_ACCOUNT_MAP: ReadonlyMap<string, ExpenseAccount> = ACCOUNT_MAP;

/**
 * Sunucu tarafı `startswith` süzgeci için en kısa ön-ek kümesi. Hesap satırları GJAE'de tarihsiz durur;
 * fiş RecId aralığı tek başına ayda ~63.000 satır tarar, ön-ekler bunu ~5.000'e indirir. İki segment
 * ("770.231"); iştirak kodları dört hane ("4100"). Hesaplanışı `definitionsState.prefixesOf`.
 */
export const EXPENSE_ACCOUNT_PREFIXES: readonly string[] = ACCOUNT_PREFIXES;
