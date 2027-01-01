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

  const activeFy = fy ?? getFinancialYear(now);
  const pnl = usePnlData();
  const pnlLoading = pnl.status === "loading";
  const pnlExports = pnl.data?.exports;
  const exportYear = pnlExports?.[activeFy.label];
  const usingExport = !!exportYear;
  const exportTotals = React.useMemo(() => {
    if (!exportYear) return null;
    const real = exportYear.realized.reduce(
      (a, r) => ({
        qty: a.qty + r.qtyTons,
        pl: a.pl + (r.netPlUsd ?? r.plUsd),
      }),
      { qty: 0, pl: 0 }
    );
    return { real, months: exportYear.realized.length };
  }, [exportYear]);

  const estTonnageLive = React.useMemo(
    () => projects.reduce((sum, p) => sum + selectTotalTons(p), 0),
    [projects]
  );
  const realizedTonnageLive = React.useMemo(
    () => projects.reduce((sum, p) => sum + (p.salesActualQtyTons ?? 0), 0),
    [projects]
  );
  const estPLLive = React.useMemo(() => aggregateEstimatedPL(projects).pl, [projects]);

  const estTonnage = forecast ? forecast.qtyTons : estTonnageLive;
  const realizedTonnage = usingExport ? exportTotals!.real.qty : pnlLoading ? 0 : realizedTonnageLive;
  const estPL = forecast ? forecast.plUsd : estPLLive;
  const realizedPLValue = usingExport ? exportTotals!.real.pl : realizedPL;
  const hasRealizedPL = usingExport ? true : !pnlLoading && realizedPL !== null;
  const contributingCount = realizedContributingCount;

  const sparkline = React.useMemo<SparkPoint[]>(() => {
    const fyy = fy ?? getFinancialYear(now);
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
    const activeFy = fyy;
    const buckets: SparkPoint[] = [];
    for (let i = 0; i < 12; i++) {
      const d = new Date(activeFy.startYear, 6 + i, 1);
      const monthKey = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
      const monthLabel = shortMonth(d);
      buckets.push({ monthKey, monthLabel, value: 0 });
    }
    const indexByKey = new Map(buckets.map((b, i) => [b.monthKey, i]));
    for (const p of projects) {
      const t = new Date(selectExecutionDate(p));
      if (Number.isNaN(t.getTime())) continue;
      const key = `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, "0")}`;
      const idx = indexByKey.get(key);
      if (idx !== undefined) buckets[idx].value++;
    }
    return buckets;
  }, [projects, now, fy, locale, pnlExports]);

  return {
    totalProjects, estTonnage, realizedTonnage, estPL, realizedPLValue, hasRealizedPL,
    usingExport, exportMonths: exportTotals?.months ?? 0, pnlLoading, contributingCount, sparkline,
  };
}
