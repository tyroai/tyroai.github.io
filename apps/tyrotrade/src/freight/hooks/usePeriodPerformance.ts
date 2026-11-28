import * as React from "react";
import { useLocale } from "@/hooks/useLocale";
import { getFinancialYear, type FinancialYear } from "@/freight/lib/dashboard/financialPeriod";
import type { Project } from "@/freight/lib/dataverse/entities";
import { shortMonth } from "@/freight/lib/monthLabel";
import { usePnlData } from "@/freight/lib/pnl/pnlStore";
import { aggregateEstimatedPL } from "@/freight/lib/selectors/aggregate";
import { selectExecutionDate, selectTotalTons } from "@/freight/lib/selectors/project";

export interface SparkPoint {
  monthKey: string;
  monthLabel: string;
  value: number;
}

/** Mali yılın 12 ayı, Temmuz → Haziran, `YYYY-MM`. */
function fyMonthKeys(fy: FinancialYear): string[] {
  return Array.from({ length: 12 }, (_, i) => {
    const d = new Date(fy.startYear, 6 + i, 1);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
  });
}

export interface PeriodPerformanceInput {
  projects: Project[];
  now?: Date;
  fy?: FinancialYear;
  realizedPL?: number | null;
  realizedContributingCount?: number;
  forecast?: { qtyTons: number; plUsd: number };
}

/**
 * Dönem Performansı'nın RAKAMLARI: proje sayısı, öngörülen ve gerçekleşen tonaj, öngörülen ve
 * gerçekleşen K&Z, 12 aylık çizgi. Kaynak sırası (E.M sunumu aktarımı, yoksa canlı türetme) burada
 * tek yerde durur; E.M Bakış'ın kartı ve tyroEnergy Overview aynı kancayı çağırır.
 */
export function usePeriodPerformance({
  projects,
  now = new Date(),
  fy,
  realizedPL = null,
  realizedContributingCount = 0,
  forecast,
}: PeriodPerformanceInput) {
  const { locale } = useLocale();
  const totalProjects = projects.length;

  // E.M sunumu aktarımı (Dataverse) seçili mali yılda varsa gerçekleşen kutuları ve çizgi
  // ondan okunur; yoksa canlı türetmeye düşülür. (Power BI aktarımı kaldırıldı: dosya herkese
  // açık pakete giriyordu ve yalnız 24-25 için yedekti.)
  const activeFy = fy ?? getFinancialYear(now);
  // ⚠️ KAYNAK SIRASI (istek üzerine): önce sağdaki "Bütçe × Gerçekleşen P&L"
  // kartının verisi (E.M sunumu aktarımı), yoksa canlı türetme.
  // İki kart yan yana aynı dönemi anlatıyor; farklı kaynaktan okusalar
  // aynı ekranda iki farklı "gerçekleşen P&L" yazardı.
  // Aktarım Dataverse'ten okunurken gerçekleşen kutuları "geliyor" der: canlı rakamı gösterip
  // birkaç saniye sonra aktarımınkine çevirmek, aynı kutuda iki farklı rakam göstermek olurdu.
  const pnl = usePnlData();
  const pnlLoading = pnl.status === "loading";
  const pnlExports = pnl.data?.exports;
  const exportYear = pnlExports?.[activeFy.label];
  const usingExport = !!exportYear;
  const exportTotals = React.useMemo(() => {
    if (!exportYear) return null;
    // Gerçekleşen P&L'in tanımı sağdaki grafikle BİREBİR aynı
    // (`PnlExportChart`: `netPlUsd ?? plUsd`).
    const real = exportYear.realized.reduce(
      (a, r) => ({
        qty: a.qty + r.qtyTons,
        pl: a.pl + (r.netPlUsd ?? r.plUsd),
      }),
      { qty: 0, pl: 0 }
    );
    return { real, months: exportYear.realized.length };
  }, [exportYear]);

  // ── Live (project-derived) figures — used as-is for FYs without an export ──
  // Estimated tonnage — Σ line quantity (kg → MT).
  const estTonnageLive = React.useMemo(
    () => projects.reduce((sum, p) => sum + selectTotalTons(p), 0),
    [projects]
  );
  // Realized tonnage — invoiced quantity (tons) from customer invoices.
  const realizedTonnageLive = React.useMemo(
    () => projects.reduce((sum, p) => sum + (p.salesActualQtyTons ?? 0), 0),
    [projects]
  );
  // Estimated net P&L (USD) — same rollup the K&Z tile / monthly chart use.
  const estPLLive = React.useMemo(() => aggregateEstimatedPL(projects).pl, [projects]);

  // ── Displayed figures ──
  // Öngörü: canlı. Gerçekleşen: E.M sunumu → canlı.
  // Öngörülen tonaj da HER ZAMAN canlı —
  // öngörülen P&L ile aynı proje kümesinden.
  const estTonnage = forecast ? forecast.qtyTons : estTonnageLive;
  const realizedTonnage = usingExport ? exportTotals!.real.qty : pnlLoading ? 0 : realizedTonnageLive;
  // Öngörülen P&L HER ZAMAN canlı: filtredeki
  // projelerin tahmini satış − alım − gideri, PBI anlık görüntüsü değil.
  const estPL = forecast ? forecast.plUsd : estPLLive;
  // Realized P&L: export total in export mode, otherwise the prop the page
  // computes (null until the expense rollup covers the filter).
  const realizedPLValue = usingExport ? exportTotals!.real.pl : realizedPL;
  const hasRealizedPL = usingExport ? true : !pnlLoading && realizedPL !== null;
  const contributingCount = realizedContributingCount;

  // Financial-year-aligned 12-month sparkline: Jul (start of FY) → Jun
  // (end of FY). Anchored at the SELECTED FY (the period filter's fyKey),
  // falling back to the FY containing `now`. Anchoring on `now` would blank
  // the chart the moment the calendar rolls into a fresh, data-less FY while
  // the user is still viewing a past year's projects.
  const sparkline = React.useMemo<SparkPoint[]>(() => {
    const fyy = fy ?? getFinancialYear(now);
    // E.M sunumu modu → ayın gerçekleşen P&L'i; kapanmamış ay 0 (çizgi yıl boyunca sürer).
    const expYear = pnlExports?.[fyy.label];
    if (expYear) {
      const byKey = new Map(
        expYear.realized.map((r) => [r.monthKey, r.netPlUsd ?? r.plUsd])
      );
      return fyMonthKeys(fyy).map((monthKey) => {
        const [y, m] = monthKey.split("-").map(Number);
        return {
          monthKey,
          monthLabel: shortMonth(new Date(y, m - 1, 1)),
          value: byKey.get(monthKey) ?? 0,
        };
      });
    }
    // Live fallback → 12-month project-intake distribution.
    const activeFy = fyy;
    const buckets: SparkPoint[] = [];
    for (let i = 0; i < 12; i++) {
      const d = new Date(activeFy.startYear, 6 + i, 1); // Jul = month 6
      const monthKey = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
      const monthLabel = shortMonth(d);
      buckets.push({ monthKey, monthLabel, value: 0 });
    }
    const indexByKey = new Map(buckets.map((b, i) => [b.monthKey, i]));
    for (const p of projects) {
      // Bucket on operasyon periyodu when set, signing date otherwise.
      const t = new Date(selectExecutionDate(p));
      if (Number.isNaN(t.getTime())) continue;
      const key = `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, "0")}`;
      const idx = indexByKey.get(key);
      if (idx !== undefined) buckets[idx].value++;
    }
    return buckets;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [projects, now, fy, locale, pnlExports]); // `locale`: ay adları dile bağlı (monthLabel.ts)

  return {
    totalProjects, estTonnage, realizedTonnage, estPL, realizedPLValue, hasRealizedPL,
    usingExport, exportMonths: exportTotals?.months ?? 0, pnlLoading, contributingCount, sparkline,
  };
}
