import * as React from "react";
import ChartHistogramIcon from "@hugeicons/core-free-icons/ChartHistogramIcon";
import { pnlTotals } from "@/freight/components/dashboard/pnlPoint";
import { LockedCard } from "@/freight/components/overview/LockedCard";
import type { EmOverviewModel } from "@/freight/hooks/useEmOverview";
import { BudgetSheet } from "./BudgetSheet";
import { monthInsight, type Insight } from "./model";
import { Chevron, Icon } from "./parts";
import { TyroNote } from "./sheet";
import { useEoLocale as useLocale } from "./strings";
import type { EnergyOverviewViewModel } from "./useEnergyOverviewModel";

const W = 640;
const PAD = { left: 44, bottom: 22, top: 10 };

/** Eksen üst sınırını "yuvarlak" bir adıma oturtur: 3 çizgi, 1-2-5 dizisinden adım. */
function niceStep(max: number): number {
  const raw = Math.max(max, 1) / 3;
  const pow = 10 ** Math.floor(Math.log10(raw));
  const unit = raw / pow;
  return (unit <= 1 ? 1 : unit <= 2 ? 2 : unit <= 5 ? 5 : 10) * pow;
}

/**
 * Bütçe ve gerçekleşen, aylık çubuklarla. Noktalar ve toplam E.M Bakış'ın grafiğiyle aynı kaynaktan
 * (`buildPnlPoints`, `pnlTotals`); ayrıntısı `BudgetSheet`. Bütçe nötr, gerçekleşen
 * paletin vurgu rengi (eksi ay kırmızı): hangi palet seçilirse seçilsin iki seri karışmaz.
 */
export function BudgetChart({ vm, m, i, height = 250 }: { vm: EmOverviewModel; m: EnergyOverviewViewModel; i: number; height?: number }) {
  const { t } = useLocale();
  const [hot, setHot] = React.useState<number | null>(null);
  const [detail, setDetail] = React.useState<{ open: boolean; month: string | null }>({ open: false, month: null });
  if (!m.cards.pnl) return <LockedCard titleKey="dash.locked.pnl" />;

  const points = m.points;
  const totals = pnlTotals(points);
  const hasBudget = points.some((p) => p.budgetPl !== null);
  const values = points.flatMap((p) => [p.budgetPl ?? 0, p.realizedPl ?? 0]);
  const step = niceStep(Math.max(...values, 0));
  const max = step * 3;
  // Eksi ay için sıfırın altına yalnız gerektiği kadar yer: yarım adım, etiketsiz.
  const min = Math.min(...values, 0) < 0 ? -step / 2 : 0;
  const H = height;
  const y = (v: number) => PAD.top + ((max - v) / (max - min)) * (H - PAD.top - PAD.bottom);
  const bw = (W - PAD.left) / Math.max(points.length, 1);
  const ticks = [0, step, step * 2, max];
  const open = (month: string | null) => setDetail({ open: true, month });
  const tip = hot != null ? points[hot] : null;
  // TYRO notu: üstüne gelinen ayın bulgusu; hiçbir ay seçili değilken dönemin (yıl başından bugüne) bulgusu.
  const period = m.insights.find((x) => x.id === "ytd") ?? m.insights.find((x) => x.id === "gap");
  const note: Insight | null | undefined = !tip
    ? period
    : (monthInsight({ month: tip.monthLabel, budget: tip.budgetPl ?? 0, forecast: 0, realized: tip.realizedPl ?? 0 }, m.usd) ??
      (tip.budgetPl != null
        ? { id: "month", tone: "warn", target: "budget", chip: "", title: { key: "eo.ins.month.pending", vars: { month: tip.monthLabel } }, body: [{ key: "eo.ins.month.planOnly", vars: { budget: m.usd(tip.budgetPl) } }] }
        : null));

  return (
    // Kartın tamamı ayrıntıyı açar (fareye kolaylık); klavye ve ekran okuyucu için başlıktaki ok
    // gerçek düğmedir. Ay sütunu kendi ayını açar ve tıklamayı karta geçirmez.
    <div className="eo-card eo-tile eo-click eo-rise" style={{ ["--i" as string]: i }} onClick={() => open(null)}>
      <div className="eo-row" style={{ flexWrap: "wrap" }}>
        <Icon icon={ChartHistogramIcon} />
        <div className="eo-sp">
          <div className="eo-eyebrow" role="heading" aria-level={3}>{t("dash.monthly.title")}</div>
          <div className="eo-sub">{vm.fyShortLabel}</div>
        </div>
        <button type="button" className="eo-iconbtn" aria-label={t("eo.chart.detail")} onClick={(e) => { e.stopPropagation(); open(null); }}>
          <Chevron />
        </button>
      </div>
      <div className="eo-legend" style={{ margin: "0.75rem 0 0.5rem" }}>
        {hasBudget && <span><i className="eo-dot" />{t("eo.bullet.budget")} <b>{m.usd(totals.budget)}</b></span>}
        <span><i className="eo-dot" data-k="re" />{t("eo.bullet.realized")} <b>{m.usd(totals.realized)}</b></span>
      </div>
      {points.length === 0 ? (
        <p className="eo-sub" style={{ margin: "auto 0" }}>
          {t(m.pnlStatus === "blank" ? "eo.blank" : m.pnlStatus === "loading" ? "eo.list.loading" : m.pnlStatus === "error" ? "eo.list.error" : "eo.band.noBudget")}
        </p>
      ) : (
        <>
        <div className="eo-chartnote">{note && <TyroNote insights={[note]} />}</div>
        <div className="eo-chart" data-hot={hot != null ? "" : undefined}>
          <svg viewBox={`0 0 ${W} ${H}`} role="group" aria-label={t("dash.monthly.title")}>
            {ticks.map((v) => (
              <g key={v}>
                <line className={v === 0 ? "grid zero" : "grid"} x1={PAD.left} x2={W} y1={y(v)} y2={y(v)} />
                <text x={PAD.left - 8} y={y(v) + 3.5} textAnchor="end">{m.usd(v)}</text>
              </g>
            ))}
            {points.map((p, k) => {
              const x = PAD.left + k * bw;
              const b = p.budgetPl;
              const r = p.realizedPl;
              return (
                <g
                  key={p.monthKey}
                  className="eo-col"
                  data-on={hot === k ? "" : undefined}
                  tabIndex={0}
                  role="button"
                  aria-label={`${p.monthLabel}: ${t("eo.bullet.budget")} ${b == null ? "—" : m.usd(b)}, ${t("eo.bullet.realized")} ${r == null ? "—" : m.usd(r)}`}
                  onPointerMove={(e) => e.pointerType === "mouse" && setHot(k)}
                  onPointerLeave={() => setHot(null)}
                  onFocus={() => setHot(k)}
                  onBlur={() => setHot(null)}
                  onClick={(e) => {
                    e.stopPropagation();
                    open(p.monthKey);
                  }}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      e.stopPropagation();
                      open(p.monthKey);
                    }
                  }}
                >
                  <rect className="hit" x={x + 2} y={PAD.top - 4} width={bw - 4} height={H - PAD.top - PAD.bottom + 8} rx={8} />
                  {b != null && b > 0 && (
                    <rect className="bar b" style={{ ["--i" as string]: k }} x={x + bw * 0.18} y={y(b)} width={bw * 0.28} height={y(0) - y(b)} rx={3} />
                  )}
                  {r != null && r >= 0 && (
                    <rect className="bar r" style={{ ["--i" as string]: k }} x={x + bw * 0.54} y={y(r)} width={bw * 0.28} height={Math.max(y(0) - y(r), r > 0 ? 2 : 0)} rx={3} />
                  )}
                  {r != null && r < 0 && (
                    <rect className="bar r dn" style={{ ["--i" as string]: k }} x={x + bw * 0.54} y={y(0)} width={bw * 0.28} height={Math.max(y(r) - y(0), 2)} rx={2} />
                  )}
                  <text x={x + bw / 2} y={H - 5} textAnchor="middle">{p.axisLabel}</text>
                </g>
              );
            })}
          </svg>
          <div
            className="eo-tip"
            data-show={tip ? "" : undefined}
            style={{ left: `clamp(0px, calc(${hot != null ? ((PAD.left + (hot + 0.5) * bw) / W) * 100 : 0}% - 4.75rem), calc(100% - 9.5rem))` }}
          >
            {tip && (
              <>
                <b>{tip.monthLabel}</b>
                <div><span>{t("eo.bullet.budget")}</span><span>{tip.budgetPl == null ? "—" : m.usd(tip.budgetPl)}</span></div>
                <div><span>{t("eo.bullet.realized")}</span><span>{tip.realizedPl == null ? "—" : m.usd(tip.realizedPl)}</span></div>
                {tip.budgetPl != null && tip.realizedPl != null && (
                  <div><span>{t("eo.chart.diff")}</span><span>{(tip.realizedPl - tip.budgetPl >= 0 ? "+" : "") + m.usd(tip.realizedPl - tip.budgetPl)}</span></div>
                )}
              </>
            )}
          </div>
        </div>
        </>
      )}
      <div onClick={(e) => e.stopPropagation()} style={{ display: "contents" }}>
        <BudgetSheet vm={vm} m={m} open={detail.open} month={detail.month} onOpenChange={(o) => setDetail((d) => ({ ...d, open: o }))} />
      </div>
    </div>
  );
}
