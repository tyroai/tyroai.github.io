import FerryBoatIcon from "@hugeicons/core-free-icons/FerryBoatIcon";
import { AnimatedNumber } from "@/freight/components/dashboard/AnimatedNumber";
import { LockedCard } from "@/freight/components/overview/LockedCard";
import type { EmOverviewModel } from "@/freight/hooks/useEmOverview";
import { useEoLocale as useLocale } from "./strings";
import { getDateNameLocale } from "@/lib/numberLocale";
import { useOverviewLive } from "@/nonagro/surface";
import { BudgetChart } from "./BudgetChart";
import { Controls, Stages, Summary } from "./Header";
import type { InsightTarget } from "./model";
import { Attention, Icon, ListCard, Tyro, usePct, Vessels, type OpenList } from "./parts";
import { PerfWidget } from "./PerfWidget";
import { PnlTable } from "./PnlTable";
import { BiPnlTable } from "./BiPnlTable";
import type { EnergyOverviewViewModel } from "./useEnergyOverviewModel";

export interface ViewProps {
  vm: EmOverviewModel;
  m: EnergyOverviewViewModel;
  onList: OpenList;
  onVessel: (projectNo: string, from: HTMLElement) => void;
  onInsight: (target: InsightTarget) => void;
}

const rise = (i: number) => ({ ["--i" as string]: i });

function Blank() {
  const { t } = useLocale();
  const live = useOverviewLive();
  if (live) return null;
  return (
    <span className="eo-chip" data-tone="warn">
      {t("eo.blank")}
    </span>
  );
}

function VesselCard({ m, onVessel, i, limit }: Pick<ViewProps, "m" | "onVessel"> & { i: number; limit?: number }) {
  const { t } = useLocale();
  return (
    <div className="eo-card eo-tile eo-rise" style={rise(i)}>
      <div className="eo-row">
        <Icon icon={FerryBoatIcon} />
        <div>
          <div className="eo-eyebrow" role="heading" aria-level={3}>{t("eo.vessels.title")}</div>
          <div className="eo-sub">{t("eo.vessels.sub")}</div>
        </div>
      </div>
      <Vessels rows={m.exposure} usd={m.usd} onOpen={onVessel} limit={limit} />
    </div>
  );
}

function TyroCard({ vm, m, onInsight, limit, i }: Pick<ViewProps, "vm" | "m" | "onInsight"> & { limit: number; i: number }) {
  return (
    <div className="eo-card eo-tile eo-rise" style={rise(i)}>
      <Tyro insights={m.insights} count={vm.totalProjects} syncLabel={vm.lastSyncLabel} limit={limit} onOpen={onInsight} />
    </div>
  );
}

export function WidgetView({ vm, m, onList, onVessel, onInsight }: ViewProps) {
  const firstName = vm.fullName?.split(" ")[0];
  const date = new Intl.DateTimeFormat(getDateNameLocale(), { weekday: "long", day: "numeric", month: "long", year: "numeric" }).format(vm.now);
  return (
    <div className="eo" data-view="widget">
      <div className="eo-hello eo-rise">
        <div className="eo-sp">
          <div className="eo-sub">
            {date} · {vm.periodScope.label} <Blank />
          </div>
          <h1>
            {vm.greeting}
            {firstName ? `, ${firstName}` : ""}
          </h1>
        </div>
        <Controls vm={vm} />
        <Stages vm={vm} />
      </div>
      <div className="eo-ga">
        <div className="half"><PerfWidget vm={vm} m={m} i={1} /></div>
        <div id="eo-chart" className="half"><BudgetChart vm={vm} m={m} i={2} /></div>
        <div className="full">
          <div className="eo-g3">
            {m.cards.demurrage ? (
              <>
                <Attention kind="det" list={m.det} usd={m.usd} onOpen={onList} i={3} />
                <Attention kind="dem" list={m.dem} usd={m.usd} onOpen={onList} i={4} />
              </>
            ) : (
              <LockedCard titleKey="dash.locked.demurrage" />
            )}
            {m.cards.pending ? <Attention kind="pay" list={m.pay} usd={m.usd} onOpen={onList} i={5} /> : <LockedCard titleKey="dash.locked.pending" />}
          </div>
        </div>
        <div className="w7"><TyroCard vm={vm} m={m} onInsight={onInsight} limit={4} i={6} /></div>
        <div className="w5"><VesselCard m={m} onVessel={onVessel} i={7} /></div>
        <div className="full"><PnlTable vm={vm} usd={m.usd} i={8} /></div>
        <BiPnlTable className="full" vm={vm} usd={m.usd} i={9} />
      </div>
    </div>
  );
}

export function SharpView({ vm, m, onList, onVessel, onInsight }: ViewProps) {
  const { t } = useLocale();
  const pct = usePct();
  const { perf, budget } = m;
  const openPeriod = () => vm.setDrawerKpi("period");
  const w = (v: number) => `${Math.max(0, Math.min(100, budget ? (v / budget.total) * 100 : 0))}%`;
  return (
    <div className="eo" data-view="sharp">
      <div className="eo-sharp">
        <div className="eo-bar eo-rise">
          <h2>{t("nav.energyOverview")}</h2>
          <Blank />
          <span className="eo-muted eo-sp"><Summary vm={vm} /></span>
          <Controls vm={vm} />
        </div>
        {m.cards.period ? (
          <div className="eo-card eo-rise" style={{ ...rise(1), overflow: "hidden" }}>
            <div className="eo-band">
              <div>
                <div className="eo-sub">{t("dash.tile.period.realPnl")}</div>
                <div className={`fig eo-num ${(perf.realizedPLValue ?? 0) < 0 ? "eo-neg" : "eo-pos"}`}>
                  {perf.hasRealizedPL ? <AnimatedNumber value={perf.realizedPLValue as number} preset="currency" currency="USD" /> : "—"}
                </div>
              </div>
              {budget ? (
                <div>
                  <p>
                    <b>{budget.total > 0 ? t("eo.band.msg", { pct: pct(budget.realized, budget.total) }) : t("eo.band.noScale")}</b>{" "}
                    <span className="eo-muted">{t("eo.band.rest", { budget: m.usd(budget.total), forecast: m.usd(perf.estPL) })}</span>
                  </p>
                  {budget.total > 0 && (
                    <div className="eo-track" role="img" aria-label={t("eo.bullet.aria", { pct: pct(budget.realized, budget.total) })}>
                      <i style={{ width: w(budget.realized) }} />
                      <u style={{ insetInlineStart: w(budget.ytd) }}>
                        <span>{t("eo.bullet.ytd", { month: budget.lastMonth })} {m.usd(budget.ytd)}</span>
                      </u>
                    </div>
                  )}
                </div>
              ) : (
                <p className="eo-muted" style={{ margin: 0 }}>
                  {m.pnlStatus === "blank"
                    ? t("eo.blank")
                    : m.pnlStatus === "loading"
                    ? t("dash.pnl.loadingTitle")
                    : m.pnlStatus === "error"
                      ? t("dash.pnl.errorTitle")
                      : m.pnlStatus === "ready" && m.points.length === 0
                        ? t("dash.pnl.pendingYearTitle", { fy: vm.fyShortLabel })
                        : t("eo.band.noBudget")}
                </p>
              )}
            </div>
            <div className="eo-strip">
              <button type="button" onClick={openPeriod}>
                <div className="eo-sub">{t("dash.tile.period.estPnl")}</div>
                <div className="eo-big eo-num"><AnimatedNumber value={perf.estPL} preset="currency" currency="USD" /></div>
              </button>
              <button type="button" onClick={openPeriod}>
                <div className="eo-sub">{t("dash.tile.period.projectCount")}</div>
                <div className="eo-big eo-num"><AnimatedNumber value={perf.totalProjects} preset="count" /></div>
              </button>
              <button type="button" onClick={openPeriod}>
                <div className="eo-sub">{t("dash.tile.period.estTonnage")}</div>
                <div className="eo-big eo-num"><AnimatedNumber value={perf.estTonnage} preset="tons" /></div>
              </button>
              <button type="button" onClick={openPeriod}>
                <div className="eo-sub">{t("dash.tile.period.realTonnage")}</div>
                <div className="eo-big eo-num"><AnimatedNumber value={perf.realizedTonnage} preset="tons" /></div>
              </button>
            </div>
          </div>
        ) : (
          <LockedCard titleKey="dash.locked.period" />
        )}
        <div className="eo-pair">
          <div id="eo-chart"><BudgetChart vm={vm} m={m} i={2} height={200} /></div>
          <div className="eo-side">
            {m.cards.demurrage ? (
              <>
                <ListCard kind="dem" list={m.dem} usd={m.usd} onOpen={onList} i={3} limit={2} />
                <ListCard kind="det" list={m.det} usd={m.usd} onOpen={onList} i={4} limit={2} />
              </>
            ) : (
              <LockedCard titleKey="dash.locked.demurrage" />
            )}
          </div>
        </div>
        <div className="eo-pair">
          <TyroCard vm={vm} m={m} onInsight={onInsight} limit={6} i={5} />
          <div className="eo-side">
            {m.cards.pending ? <ListCard kind="pay" list={m.pay} usd={m.usd} onOpen={onList} i={6} /> : <LockedCard titleKey="dash.locked.pending" />}
            <VesselCard m={m} onVessel={onVessel} i={7} limit={4} />
          </div>
        </div>
        <div style={{ marginTop: "var(--eo-gap)" }}><PnlTable vm={vm} usd={m.usd} i={8} /></div>
        <BiPnlTable style={{ marginTop: "var(--eo-gap)" }} vm={vm} usd={m.usd} i={9} />
      </div>
    </div>
  );
}
