import * as React from "react";
import { buildPnlPoints, pnlTotals } from "@/freight/components/dashboard/pnlPoint";
import { latestPnlYear } from "@/freight/components/dashboard/pnlYear";
import { scopePnlExports } from "@/freight/data/pnlScope";
import { useEmCard, usePnlSegmentScope } from "@/freight/hooks/useEmCard";
import type { EmOverviewModel } from "@/freight/hooks/useEmOverview";
import { usePeriodPerformance } from "@/freight/hooks/usePeriodPerformance";
import { formatCompactCurrency } from "@/freight/lib/format";
import { usePnlData } from "@/freight/lib/pnl/pnlStore";
import { realizedProjectPL } from "@/freight/lib/selectors/monthlyPL";
import { pendingOutstandingTotal } from "@/freight/lib/selectors/pendingTotal";
import { selectVesselName } from "@/freight/lib/selectors/project";
import { useLocale } from "@/hooks/useLocale";
import { getDateNameLocale } from "@/lib/numberLocale";
import { useOverviewLive } from "@/nonagro/surface";
import { usePeriodData } from "./blank";
import { buildInsights, buildVesselExposure, type VoyageAmount } from "./model";

export type ListState = "loading" | "error" | "ready";

export interface VoyageList {
  state: ListState;
  total: number;
  count: number;
  rows: VoyageAmount[];
  refresh?: () => void;
  busy?: boolean;
}

const usd = (v: number) => formatCompactCurrency(v);

export function useEnergyOverviewModel(vm: EmOverviewModel) {
  const { locale } = useLocale();
  const cards = {
    period: useEmCard("period"),
    pnl: useEmCard("pnl"),
    demurrage: useEmCard("demurrage"),
    pending: useEmCard("pending"),
  };

  const perfLive = usePeriodPerformance({
    projects: vm.projects,
    now: vm.now,
    fy: vm.selectedFy,
    realizedPL: vm.realizedCoversFilter ? vm.realizedAgg.pl : null,
    realizedContributingCount: vm.realizedAgg.contributingCount,
    forecast: {
      qtyTons: vm.realizedTableInvoice.total.projQtyTons,
      plUsd: vm.realizedTableInvoice.total.projPLUsd,
    },
  });
  const perf = usePeriodData(perfLive);

  const pnl = usePnlData();
  const live = useOverviewLive();
  const pnlData = live ? pnl.data : null;
  const pnlStatus = live ? pnl.status : ("blank" as const);
  const segments = usePnlSegmentScope();
  const fyLabel = vm.selectedFy.label;
  const points = React.useMemo(() => {
    const all = pnlData?.exports;
    if (!all) return [];
    return buildPnlPoints((segments ? scopePnlExports(all, segments) : all)[fyLabel], locale);
  }, [pnlData, segments, fyLabel, locale]);
  const pnlJumpTo = React.useMemo(
    () => (pnlStatus === "ready" && points.length === 0 && pnlData ? latestPnlYear(pnlData.exports, fyLabel) : null),
    [pnlStatus, points.length, pnlData, fyLabel],
  );
  const budget = React.useMemo(() => {
    if (!points.some((p) => p.budgetPl !== null)) return null;
    const totals = pnlTotals(points);
    const done = points.filter((p) => p.realizedPl !== null);
    const last = done[done.length - 1];
    const [y, m] = (last?.monthKey ?? "").split("-").map(Number);
    return {
      realized: totals.realized,
      total: totals.budget,
      ytd: done.reduce((s, p) => s + (p.budgetPl ?? 0), 0),
      lastMonth: last
        ? new Intl.DateTimeFormat(getDateNameLocale(), { month: "long" }).format(new Date(y, m - 1, 1))
        : "",
    };
  }, [points]);

  const { demurrage, detention, pending } = vm;
  const dem = React.useMemo<VoyageList>(
    () => ({
      state: demurrage.error ? "error" : !demurrage.fetchedAt ? "loading" : "ready",
      total: demurrage.totalUsd,
      count: demurrage.count,
      rows: demurrage.rows.map((r) => ({
        projectNo: r.projectNo,
        label: r.label,
        usd: r.totalUsd,
        lines: r.lineCount,
        date: r.latestDate,
        estimatedUsd: r.estimatedUsd,
        billedUsd: r.totalUsd - (r.estimatedUsd ?? 0),
      })),
      refresh: demurrage.refresh,
      busy: demurrage.isFetching,
    }),
    [demurrage],
  );
  const det = React.useMemo<VoyageList>(
    () => ({
      state: !detention.ready ? "loading" : "ready",
      total: detention.totalUsd,
      count: detention.count,
      rows: detention.rows.map((r) => ({
        projectNo: r.projectNo,
        label: r.label,
        usd: r.totalUsd,
        billedUsd: r.billedUsd,
      })),
      refresh: detention.refresh,
      busy: detention.billedFetching,
    }),
    [detention],
  );
  const pay = React.useMemo<VoyageList>(
    () => ({
      state: "ready",
      total: pendingOutstandingTotal(pending),
      count: pending.count,
      rows: pending.rows.map((r) => ({
        projectNo: r.projectNo,
        label: r.label,
        usd: r.balance ?? 0,
        days: r.docDays,
      })),
    }),
    [pending],
  );

  const exposure = React.useMemo(
    () =>
      buildVesselExposure({
        dem: cards.demurrage && dem.state === "ready" ? dem.rows : [],
        det: cards.demurrage && det.state === "ready" ? det.rows : [],
        pay: cards.pending ? pay.rows : [],
      }),
    [cards.demurrage, cards.pending, dem, det, pay],
  );

  const { projects, realizedExpenseByProject, realizedCoversFilter } = vm;
  const insights = React.useMemo(() => {
    const projectPl =
      cards.period && realizedCoversFilter
        ? projects.flatMap((p) => {
            const one = realizedProjectPL(p, realizedExpenseByProject);
            return one ? [{ label: selectVesselName(p) || p.projectName, pl: one.pl }] : [];
          })
        : null;
    const ready = (l: VoyageList) => (l.state === "ready" ? { total: l.total, rows: l.rows } : null);
    return buildInsights(
      {
        budget: cards.pnl ? budget : null,
        forecast: cards.period ? perf.estPL : null,
        dem: cards.demurrage ? ready(dem) : null,
        det: cards.demurrage ? ready(det) : null,
        pay: cards.pending ? ready(pay) : null,
        projects: projectPl,
      },
      usd,
    );
  }, [cards.period, cards.pnl, cards.demurrage, cards.pending, realizedCoversFilter, projects, realizedExpenseByProject, budget, perf.estPL, dem, det, pay]);

  return {
    cards, perf, points, pnlStatus, pnlJumpTo, segments,
    budget: cards.pnl ? budget : null, dem, det, pay, exposure, insights, usd,
  };
}

export type EnergyOverviewViewModel = ReturnType<typeof useEnergyOverviewModel>;
