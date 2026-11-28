import { type IconSvgElement } from "@hugeicons/react";
import BalanceScaleIcon from "@hugeicons/core-free-icons/BalanceScaleIcon";
import ChartLineData01Icon from "@hugeicons/core-free-icons/ChartLineData01Icon";
import Clock01Icon from "@hugeicons/core-free-icons/Clock01Icon";
import Coins02Icon from "@hugeicons/core-free-icons/Coins02Icon";
import ContainerIcon from "@hugeicons/core-free-icons/ContainerIcon";
import MoneyExchange01Icon from "@hugeicons/core-free-icons/MoneyExchange01Icon";
import Route01Icon from "@hugeicons/core-free-icons/Route01Icon";
import UserGroupIcon from "@hugeicons/core-free-icons/UserGroupIcon";
import Wallet01Icon from "@hugeicons/core-free-icons/Wallet01Icon";
import { KpiDetailDrawer, type KpiId } from "@/freight/components/dashboard/KpiDetailDrawer";
import { KpiDrawerToolbar } from "@/freight/components/dashboard/KpiDrawerToolbar";
import {
  CorridorBreakdown,
  CounterpartyBreakdown,
  CurrencyBreakdown,
  EstimatedPLBreakdown,
  ExpenseBreakdown,
  PeriodPerformanceBreakdown,
  PipelineBreakdown,
  QuantityBreakdown,
  VelocityBreakdown,
} from "@/freight/components/dashboard/kpiBreakdowns";
import {
  TONE_CARGO,
  TONE_CORRIDOR,
  TONE_COUNTERPARTY,
  TONE_CURRENCY,
  TONE_EXPENSE,
  TONE_FORECAST,
  TONE_PL,
  TONE_SEA,
  TONE_VELOCITY,
  type IconBadgeTone,
} from "@/freight/components/details/AccentIconBadge";
import type { EmOverviewModel } from "@/freight/hooks/useEmOverview";
import { useLocale } from "@/hooks/useLocale";

/**
 * KPI kartına tıklanınca açılan çekmece: başlık + arama/sıralama çubuğu + karta ait döküm.
 * Durumu (`drawerKpi`, arama, sıralama) `useEmOverview` taşır; E.M Bakış ve tyroEnergy Overview
 * aynı çekmeceyi kullanır.
 */
export function EmKpiDrawer({ vm }: { vm: EmOverviewModel }) {
  const { t } = useLocale();
  const {
    drawerKpi, closeDrawer, projects, now, drawerQuery, setDrawerQuery, deferredDrawerQuery,
    drawerSortReversed, setDrawerSortReversed, visibleDrawerCount, realizedExpenseByProject,
    realizedCoversFilter,
  } = vm;
  return (
      <KpiDetailDrawer
        open={drawerKpi !== null}
        onOpenChange={(open) => !open && closeDrawer()}
        widthClass="sm:max-w-[40rem]"
        title={drawerKpi ? t(KPI_META[drawerKpi].titleKey) : ""}
        subtitle={
          drawerKpi
            ? KPI_META[drawerKpi].subtitleKey
              ? t(KPI_META[drawerKpi].subtitleKey!).replace(
                  "{count}",
                  String(projects.length)
                )
              : undefined
            : undefined
        }
        icon={drawerKpi ? KPI_META[drawerKpi].icon : undefined}
        iconTone={drawerKpi ? KPI_META[drawerKpi].tone : undefined}
        toolbar={
          drawerKpi ? (
            <KpiDrawerToolbar
              query={drawerQuery}
              onQueryChange={setDrawerQuery}
              resultCount={visibleDrawerCount}
              totalCount={projects.length}
              sort={
                KPI_META[drawerKpi].sort
                  ? {
                      value: drawerSortReversed ? "reverse" : "default",
                      onChange: (v) => setDrawerSortReversed(v === "reverse"),
                      defaultLabel: t(KPI_META[drawerKpi].sort!.defaultKey),
                      reverseLabel: t(KPI_META[drawerKpi].sort!.reverseKey),
                    }
                  : undefined
              }
            />
          ) : null
        }
      >
        {drawerKpi === "period" && (
          <PeriodPerformanceBreakdown
            projects={projects}
            onClose={closeDrawer}
            now={now}
            query={deferredDrawerQuery}
            sortReversed={drawerSortReversed}
            realizedExpenseByProject={realizedExpenseByProject}
            hasRealizedCoverage={realizedCoversFilter}
          />
        )}
        {drawerKpi === "pl" && (
          <EstimatedPLBreakdown
            projects={projects}
            onClose={closeDrawer}
            query={deferredDrawerQuery}
            sortReversed={drawerSortReversed}
          />
        )}
        {drawerKpi === "quantity" && (
          <QuantityBreakdown
            projects={projects}
            onClose={closeDrawer}
            query={deferredDrawerQuery}
            sortReversed={drawerSortReversed}
          />
        )}
        {drawerKpi === "expense" && (
          <ExpenseBreakdown
            projects={projects}
            onClose={closeDrawer}
            query={deferredDrawerQuery}
            sortReversed={drawerSortReversed}
          />
        )}
        {drawerKpi === "pipeline" && (
          <PipelineBreakdown
            projects={projects}
            onClose={closeDrawer}
            query={deferredDrawerQuery}
          />
        )}
        {drawerKpi === "currency" && (
          <CurrencyBreakdown
            projects={projects}
            onClose={closeDrawer}
            query={deferredDrawerQuery}
          />
        )}
        {drawerKpi === "corridor" && (
          <CorridorBreakdown
            projects={projects}
            onClose={closeDrawer}
            query={deferredDrawerQuery}
            sortReversed={drawerSortReversed}
          />
        )}
        {drawerKpi === "velocity" && (
          <VelocityBreakdown
            projects={projects}
            onClose={closeDrawer}
            now={now}
            query={deferredDrawerQuery}
            sortReversed={drawerSortReversed}
          />
        )}
        {drawerKpi === "counterparty" && (
          <CounterpartyBreakdown
            projects={projects}
            onClose={closeDrawer}
            query={deferredDrawerQuery}
            sortReversed={drawerSortReversed}
          />
        )}
      </KpiDetailDrawer>
  );
}

/* ─────────── KPI metadata ─────────── */

interface KpiMeta {
  /** i18n key for the drawer header title. */
  titleKey: string;
  /** i18n key for the subtitle template — holds a `{count}` placeholder
   *  resolved against the filtered project count at render time. */
  subtitleKey?: string;
  icon: IconSvgElement;
  tone: IconBadgeTone;
  /** Optional sort flip label keys — when omitted the toolbar's sort
   *  toggle is hidden (Pipeline / Currency keep their canonical order). */
  sort?: { defaultKey: string; reverseKey: string };
}

const KPI_META: Record<KpiId, KpiMeta> = {
  period: {
    titleKey: "dash.kpi.period.title",
    subtitleKey: "dash.kpi.period.subtitle",
    icon: ChartLineData01Icon,
    tone: TONE_FORECAST,
    sort: { defaultKey: "dash.sort.period.default", reverseKey: "dash.sort.period.reverse" },
  },
  pl: {
    titleKey: "dash.kpi.pl.title",
    subtitleKey: "dash.kpi.pl.subtitle",
    icon: Coins02Icon,
    tone: TONE_PL,
    sort: { defaultKey: "dash.sort.pl.default", reverseKey: "dash.sort.pl.reverse" },
  },
  quantity: {
    titleKey: "dash.kpi.quantity.title",
    subtitleKey: "dash.kpi.quantity.subtitle",
    icon: BalanceScaleIcon,
    tone: TONE_CARGO,
    sort: { defaultKey: "dash.sort.quantity.default", reverseKey: "dash.sort.quantity.reverse" },
  },
  expense: {
    titleKey: "dash.kpi.expense.title",
    subtitleKey: "dash.kpi.expense.subtitle",
    icon: Wallet01Icon,
    tone: TONE_EXPENSE,
    sort: { defaultKey: "dash.sort.expense.default", reverseKey: "dash.sort.expense.reverse" },
  },
  pipeline: {
    titleKey: "dash.kpi.pipeline.title",
    subtitleKey: "dash.kpi.pipeline.subtitle",
    icon: ContainerIcon,
    tone: TONE_SEA,
    // Pipeline order is workflow-driven; no flip.
  },
  currency: {
    titleKey: "dash.kpi.currency.title",
    subtitleKey: "dash.kpi.currency.subtitle",
    icon: MoneyExchange01Icon,
    tone: TONE_CURRENCY,
    // Currency order is canonical (USD → EUR → TRY); no flip.
  },
  corridor: {
    titleKey: "dash.kpi.corridor.title",
    subtitleKey: "dash.kpi.corridor.subtitle",
    icon: Route01Icon,
    tone: TONE_CORRIDOR,
    sort: { defaultKey: "dash.sort.corridor.default", reverseKey: "dash.sort.corridor.reverse" },
  },
  velocity: {
    titleKey: "dash.kpi.velocity.title",
    subtitleKey: "dash.kpi.velocity.subtitle",
    icon: Clock01Icon,
    tone: TONE_VELOCITY,
    sort: { defaultKey: "dash.sort.velocity.default", reverseKey: "dash.sort.velocity.reverse" },
  },
  counterparty: {
    titleKey: "dash.kpi.counterparty.title",
    subtitleKey: "dash.kpi.counterparty.subtitle",
    icon: UserGroupIcon,
    tone: TONE_COUNTERPARTY,
    sort: { defaultKey: "dash.sort.counterparty.default", reverseKey: "dash.sort.counterparty.reverse" },
  },
};
