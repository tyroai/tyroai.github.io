/**
 * Bütçe planının MALİ YIL → MALİYET MERKEZİ → KATEGORİ → AY ağacı.
 *
 * SAF: I/O yok, React yok.
 *
 * Neden ağaç: plan 37 satır × 12 ay = 444 kayıt ve düz listede aynı merkez
 * ekranda 48 kez tekrarlıyordu. Planı yapan da okuyan da soruyu merkez
 * düzeyinde soruyor ("bu merkeze bu yıl ne ayırdık"), ay kırılımı ise
 * ancak açıldığında lazım.
 *
 * ⚠️ YILLIK BÜTÇE HER KADEMEDE TEKİLLEŞTİRİLİR, toplanmaz: kaynak alan
 * planın her aylık satırında tekrar eder (bkz. `budgetCosts.ts`). Ay
 * satırlarında yıllık tutar HİÇ basılmaz — orada tek bir ayın yanında
 * duran yıllık rakam, tam da tuzağın davet ettiği yanlış okumadır.
 */
import type { BudgetCostRow } from "@/freight/lib/dataverse/budgetCosts";
import { sumAnnualBudget } from "@/freight/lib/selectors/fixedCostsPnl";
import { costCenterLabel } from "@/freight/data/costCenterLabels";

export interface BudgetMonthNode {
  key: string;
  monthKey: string;
  monthlyBudgetUsd: number;
  /**
   * Satırın kendi açıklaması (yalnız Projected sekmesi taşır).
   *
   * ⚠️ Ay düğümü satır BAŞINA kuruluyor — aynı merkez/kategori/ay birden
   * fazla kayıt taşıyabiliyor ve her biri kendi düğümü oluyor. Bu yüzden
   * açıklama burada 1:1'dir. ÜST kademelere (kategori · merkez · yıl)
   * bilinçli olarak taşınmaz: orada birden çok satırın notunu tek hücrede
   * birleştirmek, okuyana ait olmadığı bir kaydın açıklamasını gösterirdi.
   */
  description?: string;
  /** Satırın kendi tarihi (`YYYY-MM-DD`) — Planlanan sekmesinde detay
   *  satırı ayı değil GÜNÜ yazar. */
  dateIso?: string;
}

export interface BudgetCategoryNode {
  key: string;
  category: string;
  /** Seçili pencerenin aylık bütçe toplamı. */
  periodBudgetUsd: number;
  /** Tekilleştirilmiş yıllık bütçe. */
  annualBudgetUsd: number;
  months: BudgetMonthNode[];
}

export interface BudgetCenterNode {
  key: string;
  costCenter: string;
  /** Planı taşıyan şirket adları — merkez satırının altyazısı. */
  companies: string[];
  periodBudgetUsd: number;
  annualBudgetUsd: number;
  monthCount: number;
  categories: BudgetCategoryNode[];
}

export interface BudgetYearNode {
  key: string;
  fiscalPeriod: string;
  periodBudgetUsd: number;
  annualBudgetUsd: number;
  centers: BudgetCenterNode[];
}

export interface BudgetTree {
  years: BudgetYearNode[];
  periodBudgetUsd: number;
  annualBudgetUsd: number;
  rowCount: number;
}

export function groupBudgetRows(rows: readonly BudgetCostRow[]): BudgetTree {
  const byYear = new Map<string, Map<string, Map<string, BudgetCostRow[]>>>();
  for (const r of rows) {
    const year = r.fiscalPeriod || "—";
    let centers = byYear.get(year);
    if (!centers) byYear.set(year, (centers = new Map()));
    // Merkez KİMLİĞİ kanonik ad — gerekçesi `fixedCostsPnl.ts`te
    // (`centerKey`): kapsam listesi eski ve yeni adı birden taşıyor,
    // etiketlemek tek başına ağaçta ikiz satır üretirdi.
    const center = costCenterLabel(r.costCenter);
    let cats = centers.get(center);
    if (!cats) centers.set(center, (cats = new Map()));
    const list = cats.get(r.category);
    if (list) list.push(r);
    else cats.set(r.category, [r]);
  }

  const years: BudgetYearNode[] = [];
  for (const [fiscalPeriod, centerMap] of byYear) {
    const centers: BudgetCenterNode[] = [];
    const yearRows: BudgetCostRow[] = [];

    for (const [costCenter, catMap] of centerMap) {
      const categories: BudgetCategoryNode[] = [];
      const centerRows: BudgetCostRow[] = [];
      const companies = new Set<string>();
      const centerMonths = new Set<string>();

      for (const [category, list] of catMap) {
        let period = 0;
        const months: BudgetMonthNode[] = [];
        for (const r of list) {
          period += r.monthlyBudgetUsd;
          companies.add(r.companyName || r.companyCode);
          centerMonths.add(r.monthKey);
          months.push({
            /* Sıra numarası ŞART: aynı ayda birden fazla kayıt olabiliyor
               (ölçüldü: VENEZ - TRADING · Danışmanlık · Ağustos'ta dört
               satır) ve anahtar tekrar ederse React aynı düğümü iki kez
               çizer. */
            key: `${costCenter}|${category}|${r.monthKey}|${months.length}`,
            monthKey: r.monthKey,
            monthlyBudgetUsd: r.monthlyBudgetUsd,
            description: (r as { description?: string }).description || undefined,
            dateIso: (r as { dateIso?: string }).dateIso || undefined,
          });
        }
        months.sort((a, b) => a.monthKey.localeCompare(b.monthKey));
        centerRows.push(...list);
        categories.push({
          key: `${fiscalPeriod}|${costCenter}|${category}`,
          category,
          periodBudgetUsd: period,
          annualBudgetUsd: sumAnnualBudget(list),
          months,
        });
      }

      // En büyük kalem üstte — merkez içinde de, merkezler arasında da.
      categories.sort(
        (a, b) =>
          b.periodBudgetUsd - a.periodBudgetUsd ||
          a.category.localeCompare(b.category, "tr"),
      );
      yearRows.push(...centerRows);
      centers.push({
        key: `${fiscalPeriod}|${costCenter}`,
        costCenter,
        companies: [...companies].sort((a, b) => a.localeCompare(b, "tr")),
        periodBudgetUsd: categories.reduce((a, c) => a + c.periodBudgetUsd, 0),
        annualBudgetUsd: sumAnnualBudget(centerRows),
        monthCount: centerMonths.size,
        categories,
      });
    }

    centers.sort(
      (a, b) =>
        b.periodBudgetUsd - a.periodBudgetUsd ||
        a.costCenter.localeCompare(b.costCenter, "tr"),
    );
    years.push({
      key: fiscalPeriod,
      fiscalPeriod,
      periodBudgetUsd: centers.reduce((a, c) => a + c.periodBudgetUsd, 0),
      annualBudgetUsd: sumAnnualBudget(yearRows),
      centers,
    });
  }

  // En yeni mali yıl üstte.
  years.sort((a, b) => b.fiscalPeriod.localeCompare(a.fiscalPeriod));

  return {
    years,
    periodBudgetUsd: years.reduce((a, y) => a + y.periodBudgetUsd, 0),
    annualBudgetUsd: sumAnnualBudget(rows),
    rowCount: rows.length,
  };
}
