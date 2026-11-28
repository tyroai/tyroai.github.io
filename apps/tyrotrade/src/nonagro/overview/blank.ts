import * as React from "react";
import type { EmOverviewModel } from "@/freight/hooks/useEmOverview";
import type { usePeriodPerformance } from "@/freight/hooks/usePeriodPerformance";
import type { Project } from "@/freight/lib/dataverse/entities";
import { aggregateRealizedPL } from "@/freight/lib/selectors/monthlyPL";
import type { PendingPayments } from "@/freight/lib/selectors/overview";
import { buildRealizedPLTable } from "@/freight/lib/selectors/realizedPLTable";
import { useOverviewLive } from "@/nonagro/surface";

const NO_PROJECTS: Project[] = [];
const NO_EXPENSE = new Map<string, number>();
const NO_BUDGET = new Map<string, Map<string, number>>();
const NO_PIPELINE = { loading: NO_PROJECTS, inTransit: NO_PROJECTS, atDischarge: NO_PROJECTS };
const NO_PENDING: PendingPayments = { rows: [], totalUsd: 0, count: 0 };
const NO_AGG = aggregateRealizedPL(NO_PROJECTS, NO_EXPENSE);
const noop = () => {};

type PeriodPerformance = ReturnType<typeof usePeriodPerformance>;

/**
 * Dönem Performansı, veri bağlı değilken. Kanca K&Z aktarımını kendi içinde okur, yani boş proje
 * kümesi gerçekleşen kutularını boşaltmaz; çıktı burada sıfırlanır. Çizgi aynı aylarla, sıfır değerle.
 */
export function usePeriodData(live: PeriodPerformance): PeriodPerformance {
  const on = useOverviewLive();
  return React.useMemo(
    () =>
      on
        ? live
        : {
            ...live,
            totalProjects: 0,
            estTonnage: 0,
            realizedTonnage: 0,
            estPL: 0,
            realizedPLValue: null,
            hasRealizedPL: false,
            usingExport: false,
            exportMonths: 0,
            pnlLoading: false,
            contributingCount: 0,
            sparkline: live.sparkline.map((p) => ({ ...p, value: 0 })),
          },
    [live, on],
  );
}

/**
 * Overview'un verisi bağlı değilken (`useOverviewLive` yanlış) ekranın modeli. E.M Bakış'ın
 * modeli boş proje kümesiyle yeniden kurulur: aynı seçiciler boş girdiyle çalıştığı için kartlar,
 * grafik ve tablo biçimini korur, rakam taşımaz. Projeden bağımsız kaynaklar (ödeme bekleyen,
 * demuraj, detention) boş ve "hazır" verilir; yenile düğmesi hiçbir şey çekmez.
 */
export function useOverviewData(live: EmOverviewModel): EmOverviewModel {
  const on = useOverviewLive();
  const { now, selectedFy, filters, demurrage, detention, rollup, realizedMonthly } = live;
  const totalLabel = live.realizedTableInvoice.total.monthLabel;
  const table = React.useMemo(
    () => buildRealizedPLTable(NO_PROJECTS, NO_EXPENSE, NO_BUDGET, now, selectedFy, totalLabel, filters.segments),
    [now, selectedFy, totalLabel, filters.segments],
  );
  const dem = React.useMemo(
    () => ({ ...demurrage, rows: [], totalUsd: 0, count: 0, error: null, isFetching: false, fetchedAt: now.toISOString() }),
    [demurrage, now],
  );
  const det = React.useMemo(
    () => ({ ...detention, rows: [], totalUsd: 0, count: 0, ready: true, billedFetching: false, billedError: null }),
    [detention],
  );
  const roll = React.useMemo(() => ({ ...rollup, rows: [], isFetching: false }), [rollup]);
  const monthly = React.useMemo(() => ({ ...realizedMonthly, isFetching: false }), [realizedMonthly]);

  if (on) return live;
  return {
    ...live,
    allProjects: NO_PROJECTS,
    projects: NO_PROJECTS,
    totalAvailable: 0,
    totalProjects: 0,
    inTransit: 0,
    loading: 0,
    atDischarge: 0,
    pipelineLists: NO_PIPELINE,
    rollup: roll,
    realizedMonthly: monthly,
    realizedCoversFilter: false,
    monthlyCoversFilter: false,
    realizedExpenseByProject: NO_EXPENSE,
    realizedAgg: NO_AGG,
    realizedTableInvoice: table,
    handleRealizedRefresh: noop,
    pending: NO_PENDING,
    demurrage: dem,
    detention: det,
  };
}
