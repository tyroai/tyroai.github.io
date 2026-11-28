import { GlassPanel } from "@/freight/components/glass/GlassPanel";
import { ScrollArea } from "@/components/ui/scroll-area";
import { PeriodPerformanceTile } from "@/freight/components/dashboard/tiles/PeriodPerformanceTile";
import { EmPnlChart } from "@/freight/components/dashboard/EmPnlChart";
import { EmKpiDrawer } from "@/freight/components/dashboard/EmKpiDrawer";
import { PipelineCountTooltip } from "@/freight/components/dashboard/PipelineCountTooltip";
import { AdvancedFilter } from "@/freight/components/filters/AdvancedFilter";
import { PnlPresentationButton } from "@/freight/components/dashboard/PnlPresentationButton";
import { MirrorFreshness } from "@/freight/components/common/MirrorFreshness";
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

/**
 * E.M Bakış. Veri ve durum `useEmOverview`da; bu dosya yalnız yerleşimi çizer.
 * `EmOverviewClassic` tyroEnergy Overview'da da kullanılır (aynı veri, ayrı adres).
 */
export function DashboardPage() {
  const vm = useEmOverview();
  const { isAdmin } = useAccess();
  // Power BI sürümü yalnız E.M kapsamına ait (TRD-FTB); tyroEnergy'nin genel bakışında çizilmez.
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
                {/* Karşılama tarihi arayüz dilinde: `formatDate`in her dilde
                    `dd.MM.yyyy` kuralı SAYISAL düzene ait, bu ise düz yazı —
                    İngilizce ekranda "Pazartesi, 21 Eylül" okunmuyordu.
                    Dil `getDateNameLocale()`ten: gün ve ay ADI Arapçada da
                    Arapça, rakamlar Latin (bkz. `numberLocale.js`). */}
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
              {/* Subtitle: FY context + pipeline state breakdown (loading /
                  in-transit / at-discharge counts), active filter chip, and
                  last sync timestamp when in real mode. Empty stages are
                  skipped — only meaningful counts render so the line stays
                  short and scannable. */}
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
              {/* Tazelik + Yenile: bayat aynayı yalnızca altyazıdaki damga
                  söylüyordu ve yenilemenin yolu başka sayfadaydı. Dar ekranda
                  gizli — altyazıdaki damga orada da okunuyor. */}
              {/* ⚠️ Bu satırın Yenile'si aynayı VE sayfanın canlı verisini
                  (gider toplaması + fatura tarihli küme) birden yeniler.
                  Ayrı bir düğme açılmadı: kullanıcı için "Yenile" tek bir
                  şey demeli. Bilinen sınır — satır `hidden md:flex`, yani
                  telefonda çizilmiyor (aynanın kendi tazelemesi için de
                  bugüne kadar öyleydi). */}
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
                arasaDefault={false}
                periodDefault="fy"
                resultCount={projects.length}
                totalCount={totalAvailable}
                collapsible
                // Kapsam bu sayfada SABİT (TRD-FTB portföyü, açık
                // projeler); kullanıcının tek düğmesi dönem.
                periodOnly
              />
              {/* Bütçe × Gerçekleşen P&L sunumu — filtrenin sağında, aynı
                  hap. Varsayılan yıl sayfanın dönemi; ay seçimi panelde. */}
              <PnlPresentationButton pageFy={selectedFy.label} />
            </div>
          </div>
        </GlassPanel>

        {/* 1. satır — hero kartlar: Dönem Performansı + Aylık P&L. */}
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
          {/* Aylık P&L — Power BI aktarımlarından. Mali yılı üst filtreden
              alır; trader/segment kısmını ALMAZ (statik bir PBI anlık
              görüntüsü onlara göre süzülemez), kart bunu altyazıda söyler. */}
          <EmPnlChart
            fy={fyShortLabel}
            onSelectFy={(next) =>
              setFilters((f) => ({ ...f, period: "fy", fyKey: next }))
            }
          />
        </div>

        {/* 2. satır — Birincil tablo + SAĞDA iki sefer kartı (Gemi
            Demurajları · Ödeme Bekleyen Gemiler), alt alta ve AÇILIR-KAPANIR.
            BI Version varsa o; yoksa fallback olarak Invoice Date tablosu aynı
            konuma gelir (grafikteki fallback mantığı). Kullanıcı kısıtı YOK.

            ⚠️ İki kartı tablonun YANINA yan yana koymak denenmedi ve
            denenmemeli: tablonun tabanı `min-w-[53.75rem]` (860px) ve üçe
            bölünmüş bir satırda ona `col-span-6` kalırdı — ölçüldü, 1440px
            pencerede ~559px, 1717px'te ~700px, yani sayfanın BİRİNCİL
            tablosu her genişlikte yatay kaydırmaya girerdi. Kartlar bu
            yüzden TEK kolonda alt alta; dar kolona iki liste sığsın diye de
            ikisi de kapanabiliyor (`useOverviewCardState`). */}
        <div className="grid grid-cols-12 gap-3 items-stretch">
          <div className="col-span-12 xl:col-span-9 min-w-0">
            {/* ⚠️ BİRİNCİL TABLO CANLI ERP (invoice date): rakam fişin KENDİ tarihinden ve kendi
                kurundan okunuyor. Power BI aktarımı ve onun karşılaştırma tablosu kaldırıldı (dosya
                herkese açık pakete giriyordu ve ekranda çizilmiyordu). */}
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
            {/* `xl:absolute xl:inset-0` kolonu tablonun boyuna çakar; açık
                kartlar `xl:flex-1` ile kalan yeri PAYLAŞIR, kapalı olan
                yalnız başlığı kadar yer tutar. Böylece iki liste dar
                kolonda birlikte yaşayabiliyor ve sağ kolon tabloyu hiç
                aşmıyor. xl altında kolon normal akışta, kartlar da
                kendi `max-h`leriyle sınırlı. */}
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

        {/* 3. satır — birincil tablonun Power BI sürümü (yalnız tam yönetici, `DashboardPage`).
            Ayrı satır: sağdaki kartlar birincil tablonun boyuna çakılı kalsın. */}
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


      {/* KPI detail drawer — renders the breakdown component matching
          the active tile id. Toolbar (search + sort) lives inside the
          drawer chrome between header and body, so it stays pinned
          while rows scroll under it. */}

      <EmKpiDrawer vm={vm} />
    </ScrollArea>
  );
}
