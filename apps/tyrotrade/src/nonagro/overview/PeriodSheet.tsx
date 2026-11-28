import Search01Icon from "@hugeicons/core-free-icons/Search01Icon";
import { HugeiconsIcon } from "@hugeicons/react";
import { useMediaQuery } from "@/hooks/useMediaQuery";
import { filterProject } from "@/freight/components/dashboard/kpiBreakdowns";
import type { EmOverviewModel } from "@/freight/hooks/useEmOverview";
import { realizedProjectRows } from "@/freight/lib/selectors/monthlyPL";
import { selectVesselName } from "@/freight/lib/selectors/project";
import { useOverviewLive } from "@/nonagro/surface";
import { usePct } from "./parts";
import { EoSheet, Kpis, Note, ProjectRow, Section, TyroNote } from "./sheet";
import { useEoLocale as useLocale } from "./strings";
import type { EnergyOverviewViewModel } from "./useEnergyOverviewModel";

/**
 * Dönem performansı dökümü: gerçekleşen satış, alım, gider ve K&Z; altında projeler. Satırlar E.M
 * Bakış'ın dönem çekmecesiyle AYNI seçiciden gelir (`realizedProjectRows`); arama ve sıralama durumu
 * `useEmOverview`dadır.
 */
export function PeriodSheet({ vm, m }: { vm: EmOverviewModel; m: EnergyOverviewViewModel }) {
  const usd = m.usd;
  const { t } = useLocale();
  const live = useOverviewLive();
  const pct = usePct();
  // Telefonda kısa yer tutucu: uzun cümle kutuda kırpılıp okunmuyordu; tamamı adında.
  const phone = useMediaQuery("(max-width: 639.98px)");
  const q = vm.deferredDrawerQuery;
  const all = realizedProjectRows(vm.projects, vm.realizedExpenseByProject);
  const rows = all.filter((r) => filterProject(r.p, q));
  if (vm.drawerSortReversed) rows.reverse();
  const sum = (k: "salesUsd" | "purchaseUsd" | "expenseUsd" | "plUsd") => rows.reduce((s, r) => s + r[k], 0);
  const pl = sum("plUsd");
  const sales = sum("salesUsd");
  const signed = (v: number) => (v > 0 ? "+" : "") + usd(v);
  return (
    <EoSheet
      open={vm.drawerKpi === "period"}
      onOpenChange={(o) => !o && vm.closeDrawer()}
      title={t("dash.tile.period.title")}
      subtitle={`${vm.periodScope.label} · ${t("dash.rpl.detailSub", { count: vm.projects.length })}`}
      size="lg"
      toolbar={
        // Ayrı sayaç yok: bölüm başlığındaki sayı süzülmüş satırları zaten söylüyor.
        <>
          <label className="eo-search">
            <HugeiconsIcon icon={Search01Icon} size={15} strokeWidth={2} aria-hidden="true" />
            <input
              type="search"
              value={vm.drawerQuery}
              onChange={(e) => vm.setDrawerQuery(e.target.value)}
              placeholder={t(phone ? "eo.sheet.searchShort" : "eo.sheet.search")}
              aria-label={t("eo.sheet.search")}
            />
          </label>
          <button type="button" className="eo-ghost" onClick={() => vm.setDrawerSortReversed(!vm.drawerSortReversed)}>
            {t(vm.drawerSortReversed ? "eo.sheet.sortLow" : "eo.sheet.sortHigh")}
          </button>
        </>
      }
    >
      {!live ? (
        <Note>{t("eo.blank")}</Note>
      ) : !vm.realizedCoversFilter ? (
        <Note>{t("dash.bk.period.computing")}</Note>
      ) : rows.length === 0 ? (
        <Note>{t("dash.bk.period.empty")}</Note>
      ) : (
        <>
          <Kpis
            items={[
              { label: t("dash.bk.period.sales"), value: usd(sales) },
              { label: t("dash.bk.period.purchase"), value: usd(sum("purchaseUsd")) },
              { label: t("dash.bk.period.expense"), value: usd(sum("expenseUsd")) },
              { label: t("dash.tile.period.realPL"), value: signed(pl), tone: pl < 0 ? "neg" : "pos", sub: sales > 0 ? pct(pl, sales) : undefined },
            ]}
          />
          {/* Arama açıkken not gösterilmez: bulgu bütün projeleri anlatır, süzülmüş listeyi değil. */}
          {!q.trim() && <TyroNote insights={[m.insights.find((x) => x.id === "concentration"), m.insights.find((x) => x.id === "loss")]} />}
          <Section title={t("dash.tile.period.realPL")} count={rows.length} tone="real" aside={signed(pl)}>
            {rows.map((r) => (
              <ProjectRow
                key={r.p.projectNo}
                projectNo={r.p.projectNo}
                segment={r.p.segment}
                name={r.p.projectName}
                vessel={selectVesselName(r.p)}
                meta={`${t("dash.bk.period.sales")} ${usd(r.salesUsd)} · ${t("dash.bk.period.purchase")} ${usd(r.purchaseUsd)} · ${t("dash.bk.period.expense")} ${usd(r.expenseUsd)}`}
                amount={signed(r.plUsd)}
                tone={r.plUsd < 0 ? "neg" : r.plUsd > 0 ? "pos" : undefined}
                sub={r.marginPct != null ? pct(r.plUsd, r.salesUsd) : undefined}
              />
            ))}
          </Section>
        </>
      )}
    </EoSheet>
  );
}
