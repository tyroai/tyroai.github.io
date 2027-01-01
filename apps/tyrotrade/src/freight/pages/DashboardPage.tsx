import { GlassPanel } from "@/freight/components/glass/GlassPanel";
import { ScrollArea } from "@/components/ui/scroll-area";
import { PeriodPerformanceTile } from "@/freight/components/dashboard/tiles/PeriodPerformanceTile";
import { EmPnlChart } from "@/freight/components/dashboard/EmPnlChart";
import { EmKpiDrawer } from "@/freight/components/dashboard/EmKpiDrawer";
import { PipelineCountTooltip } from "@/freight/components/dashboard/PipelineCountTooltip";
import { AdvancedFilter } from "@/freight/components/filters/AdvancedFilter";
import { PnlPresentationButton } from "@/freight/components/dashboard/PnlPresentationButton";
import { MirrorFreshness } from "@/freight/components/common/MirrorFreshness";
import { VesselSourceToggle } from "@/freight/components/projects/VesselSourceToggle";
import { useExposureSource } from "@/freight/data/exposureSource";
import AnchorIcon from "@hugeicons/core-free-icons/AnchorIcon";
import ContainerIcon from "@hugeicons/core-free-icons/ContainerIcon";
import Route01Icon from "@hugeicons/core-free-icons/Route01Icon";
import { ProjectsEmptyState } from "@/freight/components/projects/ProjectsEmptyState";
import { RealizedPLTable } from "@/freight/components/dashboard/RealizedPLTable";
import { RealizedPLDetailSheet } from "@/freight/components/dashboard/RealizedPLDetailSheet";
import { PendingPaymentsCard } from "@/freight/components/overview/PendingPaymentsCard";
import { DemurrageCard } from "@/freight/components/overview/DemurrageCard";
import {
  DASHBOARD_SHIP_PLAN_DEFAULT,
  useEmOverview,
  type EmOverviewModel,
} from "@/freight/hooks/useEmOverview";
import { EmBiRealizedCard } from "@/freight/components/dashboard/EmBiRealizedCard";
import { getDateNameLocale } from "@/lib/numberLocale";
import { useLocale } from "@/hooks/useLocale";
import { useAccess } from "@/hooks/useAccess";
import type { ReactNode } from "react";

export function DashboardPage() {
  const vm = useEmOverview();
  const { isAdmin } = useAccess();
  const bi = isAdmin ? (
    <EmBiRealizedCard fyStartYear={vm.selectedFy.startYear} fyLabel={vm.fyShortLabel} />
  ) : undefined;
  return <EmOverviewClassic vm={vm} belowTable={bi} />;
}

export function EmOverviewClassic({ vm, belowTable }: { vm: EmOverviewModel; belowTable?: ReactNode }) {
  const { t } = useLocale();
  const {
    now, locale, fullName, filters, setFilters, setDrawerKpi, isEmpty, allProjects, projects,
    totalAvailable, activeFilterCount, totalProjects, inTransit, loading, atDischarge, pipelineLists,
    rollup, realizedMonthly, realizedCoversFilter, monthlyCoversFilter, realizedAgg,
    realizedTableInvoice, handleRealizedRefresh, selectedFy, fyShortLabel, periodScope, pending,
    demurrage, detention, overviewCards, detailMonth, setDetailMonth, openMonthDetailInvoice,
    greeting, lastSyncLabel,
  } = vm;
  const exposureSource = useExposureSource();

  if (isEmpty) {
    return <ProjectsEmptyState />;
  }

  return (
    <ScrollArea className="h-full">
      <div className="space-y-3 pb-3">
        <GlassPanel tone="default" className="rounded-2xl">
          <div className="px-5 py-4 flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="text-[0.6875rem] uppercase tracking-wider text-muted-foreground">
                {
}
                {new Intl.DateTimeFormat(getDateNameLocale(), {
                  weekday: "long",
                  day: "numeric",
                  month: "long",
                  year: "numeric",
                }).format(now)}
              </div>
              <h2 className="text-xl font-semibold tracking-tight">
                {greeting}{fullName ? `, ${fullName}` : ""}
              </h2>
              {
}
              <p className="text-sm text-muted-foreground">
                <span className="font-semibold text-foreground">
                  {periodScope.label}
                </span>{" "}
                {periodScope.preposition}{" "}
                <span className="font-semibold text-foreground">
                  {totalProjects} {t("dash.greeting.projectsTracked")}
                </span>{" "}
                {t("dash.greeting.tracking")}
                {(inTransit > 0 || loading > 0 || atDischarge > 0) && (
                  <span className="ml-0.5 inline-flex items-baseline flex-wrap gap-x-1.5">
                    {inTransit > 0 && (
                      <PipelineCountTooltip
                        count={inTransit}
                        label={t("dash.greeting.inTransit")}
                        icon={Route01Icon}
                        projects={pipelineLists.inTransit}
                        locale={locale}
                        t={t}
                      />
                    )}
                    {loading > 0 && (
                      <>
                        {inTransit > 0 && (
                          <span className="text-foreground/40">·</span>
                        )}
                        <PipelineCountTooltip
                          count={loading}
                          label={t("dash.greeting.loading")}
                          icon={ContainerIcon}
                          projects={pipelineLists.loading}
                          locale={locale}
                          t={t}
                        />
                      </>
                    )}
                    {atDischarge > 0 && (
                      <>
                        {(inTransit > 0 || loading > 0) && (
                          <span className="text-foreground/40">·</span>
                        )}
                        <PipelineCountTooltip
                          count={atDischarge}
                          label={t("dash.greeting.atDischarge")}
                          icon={AnchorIcon}
                          projects={pipelineLists.atDischarge}
                          locale={locale}
                          t={t}
                        />
                      </>
                    )}
                    <span>.</span>
                  </span>
                )}
                {activeFilterCount > 0 && (
                  <span className="ml-1.5 text-foreground/70">
                    · <span className="font-medium">{activeFilterCount}</span>{" "}
                    {t("dash.greeting.filtersActive")}
                  </span>
                )}
                {lastSyncLabel && (
                  <span className="ml-1.5 text-muted-foreground/70">
                    · {t("dash.greeting.lastSync")} {lastSyncLabel}
                  </span>
                )}
              </p>
            </div>
            <div className="flex items-center gap-3">
              {
}
              {
}
              { }
              <div className="hidden md:block">
                <VesselSourceToggle variant="classic" source={exposureSource} prefix="ov.source" />
              </div>
              <MirrorFreshness
                className="hidden md:flex"
                onAlsoRefresh={handleRealizedRefresh}
                alsoBusy={rollup.isFetching || realizedMonthly.isFetching}
              />
              <AdvancedFilter
                projects={allProjects}
                filters={filters}
                onChange={setFilters}
                shipPlanDefault={DASHBOARD_SHIP_PLAN_DEFAULT}
                terminalDefault={false}
                periodDefault="fy"
                resultCount={projects.length}
                totalCount={totalAvailable}
                collapsible
                periodOnly
              />
              {
}
              <PnlPresentationButton pageFy={selectedFy.label} />
            </div>
          </div>
        </GlassPanel>

        { }
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-3 items-stretch">
          <PeriodPerformanceTile
            projects={projects}
            now={now}
            fy={selectedFy}
            onClick={() => setDrawerKpi("period")}
            realizedPL={realizedCoversFilter ? realizedAgg.pl : null}
            realizedMarginPct={
              realizedCoversFilter ? realizedAgg.marginPct : null
            }
            realizedContributingCount={realizedAgg.contributingCount}
            realizedFetching={rollup.isFetching}
            forecast={{
              qtyTons: realizedTableInvoice.total.projQtyTons,
              plUsd: realizedTableInvoice.total.projPLUsd,
            }}
          />
          {
}
          <EmPnlChart
            fy={fyShortLabel}
            onSelectFy={(next) =>
              setFilters((f) => ({ ...f, period: "fy", fyKey: next }))
            }
          />
        </div>

        {
}
        <div className="grid grid-cols-12 gap-3 items-stretch">
          <div className="col-span-12 xl:col-span-9 min-w-0">
            {
}
            <RealizedPLTable
              data={realizedTableInvoice}
              hasRealizedCoverage={monthlyCoversFilter && realizedCoversFilter}
              isFetching={rollup.isFetching || realizedMonthly.isFetching}
              onRefresh={handleRealizedRefresh}
              onSelectMonth={openMonthDetailInvoice}
              fyLabel={fyShortLabel}
              title={t("dash.rpl.title")}
              subtitle={`${fyShortLabel} · ${t("dash.rpl.subtitleInvoice")}`}
            />
          </div>
          <div className="col-span-12 xl:col-span-3 min-w-0 relative">
            {
}
            <div className="xl:absolute xl:inset-0 flex flex-col gap-3">
              <DemurrageCard
                demurrage={demurrage}
                detention={detention}
                scopeLabel={periodScope.label}
                open={overviewCards.isOpen("demurrage")}
                onToggle={() => overviewCards.toggle("demurrage")}
              />
              <PendingPaymentsCard
                pending={pending}
                open={overviewCards.isOpen("pending")}
                onToggle={() => overviewCards.toggle("pending")}
              />
            </div>
          </div>
        </div>

        {
}
        {belowTable && (
          <div className="grid grid-cols-12 gap-3">
            <div className="col-span-12 xl:col-span-9 min-w-0">{belowTable}</div>
          </div>
        )}
      </div>

      <RealizedPLDetailSheet
        open={detailMonth !== null}
        onOpenChange={(o) => !o && setDetailMonth(null)}
        detail={detailMonth}
      />


      {
}

      <EmKpiDrawer vm={vm} />
    </ScrollArea>
  );
}
