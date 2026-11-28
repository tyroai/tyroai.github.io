import {
  SUBSIDIARY_ACCOUNTS,
  SUBSIDIARY_CENTER,
  type ExpenseAccount,
} from "@/freight/lib/definitions/definitionsState";

/**
 * İŞTİRAKLERİN HESAP PLANI ve MALİYET MERKEZİ EŞLEMESİ (tablolar: `tyro_TradeCompany.
 * tyro_DefaultCostCenter`, `tyro_TradeExpenseAccount` kaynak = iştirak).
 *
 * Irak tarafı (SAMA · MFZC) BAŞKA bir hesap planı kullanır (yedi haneli `4100501`); Batı Afrika
 * (GANA · TGAN · TNGA) Türk planını kullanır ama satırları "ADM" merkezinde durur. Çare ikisinde de
 * aynı: **maliyet merkezi ŞİRKETTEN türetilir** — bu şirketlerin satırları, ERP'de ne yazdığına
 * bakılmaksızın raporun kendi merkezine yazılır. Ayrıntı: `docs/features/sabit-giderler.md`.
 */
export const SUBSIDIARY_COST_CENTER: Readonly<Record<string, string>> = SUBSIDIARY_CENTER;

/** SAMA/MFZC'nin hesap planı. `category` ERP'nin Türkçe kategori yazımıdır (P&L eşleştirme anahtarı);
 *  ekrandaki İngilizce ad `expenseCategoryLabels.ts`ten gelir. */
export const SUBSIDIARY_EXPENSE_ACCOUNTS: readonly ExpenseAccount[] = SUBSIDIARY_ACCOUNTS;
