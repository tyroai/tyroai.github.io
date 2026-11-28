/**
 * Bütçe verisinin DÜZ kolon tanımı.
 *
 * Sekme artık ağaç çiziyor (`BudgetGroupTable`); bu liste iki yerde
 * yaşamaya devam ediyor ve ikisi de düz veri istiyor: **arama kapsamı**
 * çipi (hangi alanda arıyoruz) ve **Excel çıktısı**. Sıralama/sürükleme
 * tanımı YOK — ağacın sırası kendi kuralı, kolon başlığından
 * değiştirilmiyor.
 */
import type { BudgetCostRow } from "@/freight/lib/dataverse/budgetCosts";
import { monthLabel } from "@/freight/lib/dataverse/budgetCosts";
import { categoryLabel } from "@/freight/data/expenseCategoryLabels";
import { costCenterLabel } from "@/freight/data/costCenterLabels";
import { getNumberLocale } from "@/lib/numberLocale";

/** `description` YALNIZ Planlanan satırlarında dolu — bütçe satırında alan
 *  hiç yok ve kolon da çizilmiyor (bkz. `PLANNED_COLUMNS`). */
export type BudgetField = keyof BudgetCostRow | "monthLabel" | "description";

export interface BudgetColumn {
  field: BudgetField;
  labelKey: string;
  align?: "right";
  wide?: boolean;
  width: number;
}

export const BUDGET_COLUMNS: readonly BudgetColumn[] = [
  { field: "companyName", labelKey: "fc.budget.col.company", wide: true, width: 230 },
  { field: "costCenter", labelKey: "fc.budget.col.costCenter", width: 210 },
  { field: "category", labelKey: "fc.budget.col.category", width: 200 },
  { field: "monthLabel", labelKey: "fc.budget.col.month", width: 110 },
  { field: "monthlyBudgetUsd", labelKey: "fc.budget.col.monthly", align: "right", width: 150 },
  { field: "annualBudgetUsd", labelKey: "fc.budget.col.annual", align: "right", width: 150 },
  { field: "fiscalPeriod", labelKey: "fc.budget.col.fiscalPeriod", width: 110 },
];

/**
 * Planlanan sekmesinin DÜZ kolonları (Excel çıktısı).
 *
 * Alanlar aynı, yalnız iki tutar kolonunun ETİKETİ farklı: o sekmedeki
 * tutar bir bütçe değil bir plan, "Aylık Bütçe" başlığıyla dışa aktarmak
 * dosyayı okuyan kişiyi yanıltırdı. `field` adları korunuyor ki
 * `budgetCellText` ve sıralama tek kod üzerinden çalışsın.
 */
const PLANNED_LABELS: Record<string, string> = {
  monthlyBudgetUsd: "fc.planned.col.monthly",
  annualBudgetUsd: "fc.planned.col.annual",
};
export const PLANNED_COLUMNS: readonly BudgetColumn[] = [
  ...BUDGET_COLUMNS.map((c) =>
    PLANNED_LABELS[c.field] ? { ...c, labelKey: PLANNED_LABELS[c.field] } : c,
  ),
  /* Yalnız bu sekmede: açıklama satır BAŞINA yazılıyor ve düz çıktıda her
     satır zaten tekil, yani 1:1 korunuyor. Bütçe entity'sinde karşılığı
     yok, `BUDGET_COLUMNS` dokunulmadan kalıyor. */
  { field: "description", labelKey: "fc.planned.col.description", wide: true, width: 260 },
];

/** Tutarlar kuruşuyla — gerçekleşen tablosundaki `formatUsd` ile aynı biçim. */
function formatUsd(n: number): string {
  return new Intl.NumberFormat(getNumberLocale(), {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(n);
}

/**
 * Bir bütçe satırının bir alanının DÜZ METNİ.
 *
 * Arama samanlığı ve Excel çıktısı bunu okur; ikisi ayrı bir biçimlendirici
 * kullansaydı kullanıcının ekranda gördüğü değerle aradığı değer ayrışırdı.
 * (Ağaç görünümü kendi hücrelerini kendi basar; bu fonksiyon DÜZ veri
 * temsilidir.)
 */
export function budgetCellText(
  row: BudgetCostRow,
  field: BudgetField,
  locale: string,
): string {
  if (field === "monthLabel") return monthLabel(row.monthKey, locale);
  // Kategori ekran adıyla — gerekçesi `expenseCategoryLabels.ts`te.
  if (field === "category") return categoryLabel(row.category);
  // Maliyet merkezi de: ağaç kanonik adı gösteriyor, arama samanlığı ve
  // Excel çıktısı ondan ayrışmamalı (`costCenterLabels.ts`).
  if (field === "costCenter") return costCenterLabel(row.costCenter);
  const value = (row as BudgetCostRow & { description?: string })[
    field as keyof BudgetCostRow | "description"
  ];
  if (field === "monthlyBudgetUsd" || field === "annualBudgetUsd") {
    return formatUsd(value as number);
  }
  return String(value ?? "").trim();
}
