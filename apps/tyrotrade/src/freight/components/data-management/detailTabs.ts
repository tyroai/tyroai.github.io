import {
  CHILD_PROJECT_ID_COLUMNS,
  EXPENSE_COLUMNS,
  EXPENSE_LINE_COLUMNS,
  EXPENSE_LINE_NUMBER_COLUMNS,
  EXPENSE_NUMBER_COLUMNS,
  PROJECT_LINE_DISPLAY_COLUMNS,
  PROJECT_LINE_NUMBER_COLUMNS,
  PURCHASE_COLUMNS,
  PURCHASE_NUMBER_COLUMNS,
  SALES_COLUMNS,
  SALES_NUMBER_COLUMNS,
  SHIP_DISPLAY_COLUMNS,
  SHIP_HIDDEN_COLUMNS,
} from "@/freight/lib/dataverse/columnOrder";

/**
 * Seçili projenin altı veri kümesi: kolonlar, boş durum metni ve durum kuralı. Eski alt panel
 * (`ProjectDetailPanel`) ve yeni tasarımın çekmecesi aynı tanımı okur; iki yüzey aynı projede
 * farklı kolon ya da farklı "satır yok" söylemez.
 */

export type ChildTabKey = "lines" | "ship" | "expense" | "actualExpense" | "sales" | "purchase";

type Row = Record<string, unknown>;

/** Bir alt sekmenin verisi ve durumu. */
export interface DetailSource {
  rows: Row[];
  /** İstek yolda (satırlar henüz yok). */
  pending?: boolean;
  /** Sorulmadı: önbellekte yok ve istek atılmadı. */
  notFetched?: boolean;
  error?: string | null;
}

export interface DetailTabConfig {
  label: string;
  emptyKey: string;
  columnOrderId: string;
  columns?: string[];
  priorityColumns?: readonly string[];
  hideColumns?: readonly string[];
  numberColumns?: readonly string[];
}

// Masraf adı (`mserp_expensename`) sanal kolon: satırlara sayfada eklenir.
const EXPENSE_VIEW_COLUMNS = [
  "mserp_tryexpensetype",
  "mserp_expensename",
  ...EXPENSE_COLUMNS.filter((c) => c !== "mserp_tryexpensetype"),
];

export const DETAIL_TABS: Record<ChildTabKey, DetailTabConfig> = {
  lines: {
    label: "dm.tab.lines",
    emptyKey: "dm.empty.proj.lines",
    columnOrderId: "lines",
    // Gösterilen küme çekilenden dar: kalan alanlar composeProjects ve Excel için.
    columns: [...PROJECT_LINE_DISPLAY_COLUMNS],
    numberColumns: PROJECT_LINE_NUMBER_COLUMNS,
  },
  ship: {
    label: "dm.tab.ship",
    emptyKey: "dm.empty.proj.ship",
    columnOrderId: "ship",
    priorityColumns: SHIP_DISPLAY_COLUMNS,
    // RecID aramaları ve teknik alanlar ekranda bir şey söylemiyor (Excel'de kalır).
    hideColumns: SHIP_HIDDEN_COLUMNS,
  },
  expense: {
    label: "dm.tab.expense",
    emptyKey: "dm.empty.proj.expense",
    columnOrderId: "expense",
    columns: EXPENSE_VIEW_COLUMNS,
    hideColumns: CHILD_PROJECT_ID_COLUMNS,
    numberColumns: EXPENSE_NUMBER_COLUMNS,
  },
  actualExpense: {
    label: "dm.tab.actualExpense",
    emptyKey: "dm.empty.proj.actualExpense",
    columnOrderId: "actual-expense",
    columns: [...EXPENSE_LINE_COLUMNS, "mserp_refexpenseid"],
    hideColumns: CHILD_PROJECT_ID_COLUMNS,
    numberColumns: EXPENSE_LINE_NUMBER_COLUMNS,
  },
  sales: {
    label: "dm.tab.sales",
    emptyKey: "dm.empty.proj.sales",
    columnOrderId: "sales",
    columns: [...SALES_COLUMNS],
    hideColumns: CHILD_PROJECT_ID_COLUMNS,
    numberColumns: SALES_NUMBER_COLUMNS,
  },
  purchase: {
    label: "dm.tab.purchase",
    emptyKey: "dm.empty.proj.purchase",
    columnOrderId: "purchase",
    columns: [...PURCHASE_COLUMNS],
    hideColumns: CHILD_PROJECT_ID_COLUMNS,
    numberColumns: PURCHASE_NUMBER_COLUMNS,
  },
};

export const DETAIL_ORDER: ChildTabKey[] = ["lines", "ship", "expense", "actualExpense", "sales", "purchase"];

/**
 * Sekmenin boş durum metninin anahtarı ve ön eki. Proje seçili değilken çağrılmaz.
 * Sıra: hata → sorulmadı → bu projede satır yok ("soramadık ≠ veri yok").
 */
export function detailEmpty(tab: ChildTabKey, src: DetailSource): { key: string; error?: string } {
  if (src.error) return { key: "dm.banner.error", error: src.error };
  if (src.notFetched) return { key: "dm.empty.notFetched" };
  return { key: DETAIL_TABS[tab].emptyKey };
}
