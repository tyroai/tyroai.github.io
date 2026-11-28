import * as React from "react";
import ChartLineData01Icon from "@hugeicons/core-free-icons/ChartLineData01Icon";
import { AnimatedNumber } from "@/freight/components/dashboard/AnimatedNumber";
import { LockedCard } from "@/freight/components/overview/LockedCard";
import type { EmOverviewModel } from "@/freight/hooks/useEmOverview";
import type { SparkPoint } from "@/freight/hooks/usePeriodPerformance";
import { useEoLocale as useLocale } from "./strings";
import { Bullet, Chevron, Icon } from "./parts";
import type { EnergyOverviewViewModel } from "./useEnergyOverviewModel";

/**
 * Aylık çizgi: dolu yeşil gerçekleşen (yalnız kapanmış aylar, sonda nokta), kesikli nötr tahmin.
 * Kapanmamış ayı sıfıra çekmez: çizgi son gerçekleşen ayda biter. Fareyle ayın üstüne gelince
 * kılavuz çizgi, noktalar ve o ayın rakamları görünür (dokunmatikte kartın kendisi dökümü açar).
 */
function Spark({
  points,
  done,
  forecast,
  usd,
  labels,
}: {
  points: SparkPoint[];
  done: number;
  forecast: (number | null)[];
  usd: (v: number) => string;
  labels: { realized: string; forecast: string };
}) {
  const [hot, setHot] = React.useState<number | null>(null);
  const real = points.slice(0, Math.max(done, 0)).map((p) => p.value);
  const plan = forecast.slice(0, forecast.reduce<number>((last, v, i) => (v ? i + 1 : last), 0)).map((v) => v ?? 0);
  if (real.length < 2 && plan.length < 2) return null;
  const W = 640;
  const H = 96;
  const max = Math.max(...real, ...plan, 0);
  const min = Math.min(...real, ...plan, 0);
  const span = max - min || 1;
  const step = W / (points.length - 1);
  const x = (i: number) => i * step;
  const y = (v: number) => 6 + ((max - v) / span) * (H - 12);
  const path = (a: number[]) => a.map((v, i) => `${i ? "L" : "M"}${x(i).toFixed(1)} ${y(v).toFixed(1)}`).join(" ");
  const end = real.length - 1;
  const hotReal = hot != null && hot < real.length ? real[hot] : null;
  const hotPlan = hot != null && hot < plan.length ? plan[hot] : null;
  return (
    <div className="eo-sparkwrap" onPointerLeave={() => setHot(null)}>
      <svg className="eo-spark" viewBox={`0 0 ${W} ${H + 18}`} aria-hidden="true">
        <line className="g" x1={0} x2={W} y1={y(0)} y2={y(0)} />
        {plan.length > 1 && <path className="f" d={path(plan)} />}
        {real.length > 1 && (
          <>
            <path className="a" d={`${path(real)} L${x(end)} ${y(0)} L0 ${y(0)}Z`} />
            <path className="l" pathLength={1} d={path(real)} />
            {hot == null && <circle cx={x(end)} cy={y(real[end])} r={4.5} />}
          </>
        )}
        {hot != null && (
          <>
            <line className="guide" x1={x(hot)} x2={x(hot)} y1={0} y2={H} />
            {hotPlan != null && <circle className="p" cx={x(hot)} cy={y(hotPlan)} r={4} />}
            {hotReal != null && <circle cx={x(hot)} cy={y(hotReal)} r={4.5} />}
          </>
        )}
        {points.map((p, i) => (
          <text key={p.monthKey} data-on={hot === i ? "" : undefined} x={x(i)} y={H + 14} textAnchor={i === 0 ? "start" : i === points.length - 1 ? "end" : "middle"}>
            {p.monthLabel}
          </text>
        ))}
        {points.map((p, i) => (
          <rect
            key={p.monthKey}
            className="hit"
            x={x(i) - step / 2}
            y={0}
            width={step}
            height={H + 18}
            onPointerMove={(e) => e.pointerType === "mouse" && setHot(i)}
          />
        ))}
      </svg>
      <div
        className="eo-tip"
        data-show={hot != null && (hotReal != null || hotPlan != null) ? "" : undefined}
        style={{ left: `clamp(0px, calc(${hot != null ? (x(hot) / W) * 100 : 0}% - 4.75rem), calc(100% - 9.5rem))` }}
      >
        {hot != null && (
          <>
            <b>{points[hot].monthLabel}</b>
            {hotReal != null && <div><span>{labels.realized}</span><span>{usd(hotReal)}</span></div>}
            {hotPlan != null && <div><span>{labels.forecast}</span><span>{usd(hotPlan)}</span></div>}
          </>
        )}
      </div>
    </div>
  );
}

/** Widget görünümünün Dönem Performansı kartı: rakam, bütçe çubuğu, aylık çizgi, üç alt rakam. */
export function PerfWidget({ vm, m, i }: { vm: EmOverviewModel; m: EnergyOverviewViewModel; i: number }) {
  const { t } = useLocale();
  if (!m.cards.period) return <LockedCard titleKey="dash.locked.period" />;
  const { perf, budget } = m;
  const diff = budget ? budget.realized - budget.ytd : null;
  // Kapanmış ay sayısı grafikle aynı noktalardan; tahmin canlı tablonun aylık tahmini K&Z'si.
  const done = perf.usingExport ? m.points.filter((p) => p.realizedPl !== null).length : perf.sparkline.length;
  const byMonth = new Map(vm.realizedTableInvoice.rows.map((r) => [r.monthKey, r.projPLUsd]));
  const forecast = perf.usingExport ? perf.sparkline.map((p) => byMonth.get(p.monthKey) ?? null) : [];
  return (
    <button type="button" className="eo-card eo-tile eo-rise" style={{ ["--i" as string]: i }} onClick={() => vm.setDrawerKpi("period")}>
      <div className="eo-row">
        <Icon icon={ChartLineData01Icon} />
        <div className="eo-sp">
          <div className="eo-eyebrow" role="heading" aria-level={3}>{t("dash.tile.period.title")}</div>
          <div className="eo-sub">{vm.fyShortLabel}</div>
        </div>
        <Chevron />
      </div>
      <div className="eo-row" style={{ alignItems: "flex-end", margin: "1rem 0 0.75rem", flexWrap: "wrap" }}>
        <div>
          <div className="eo-sub">{t("dash.tile.period.realPnl")}</div>
          <div className={`eo-big eo-num ${(perf.realizedPLValue ?? 0) < 0 ? "eo-neg" : "eo-pos"}`} style={{ ["--eo-big" as string]: "2.5rem" }}>
            {perf.hasRealizedPL ? <AnimatedNumber value={perf.realizedPLValue as number} preset="currency" currency="USD" /> : "—"}
          </div>
        </div>
        <span className="eo-sp" />
        {budget && diff != null && budget.ytd > 0 && (
          <span className="eo-chip" data-tone={diff < 0 ? "bad" : undefined} style={{ marginBottom: "0.375rem" }}>
            {t(diff < 0 ? "eo.ins.ytd.below" : "eo.ins.ytd.above", { month: budget.lastMonth, diff: m.usd(Math.abs(diff)) })}
          </span>
        )}
      </div>
      <Bullet m={m} />
      <div style={{ marginTop: "1rem" }}>
        <Spark
          points={perf.sparkline}
          done={done}
          forecast={forecast}
          usd={m.usd}
          labels={{ realized: t("eo.bullet.realized"), forecast: t("eo.bullet.forecast") }}
        />
        {forecast.length > 0 && (
          <div className="eo-legend" style={{ marginTop: "0.375rem" }}>
            <span><i className="eo-dot" data-k="re" />{t("eo.bullet.realized")}</span>
            <span><i className="eo-dot" data-k="fc" />{t("eo.bullet.forecast")}</span>
          </div>
        )}
      </div>
      <div className="eo-kp">
        <div>
          <div className="eo-sub">{t("dash.tile.period.projectCount")}</div>
          <b className="eo-num"><AnimatedNumber value={perf.totalProjects} preset="count" /></b>
        </div>
        <div>
          <div className="eo-sub">{t("dash.tile.period.estTonnage")}</div>
          <b className="eo-num"><AnimatedNumber value={perf.estTonnage} preset="tons" /></b>
        </div>
        <div>
          <div className="eo-sub">{t("dash.tile.period.realTonnage")}</div>
          <b className="eo-num"><AnimatedNumber value={perf.realizedTonnage} preset="tons" /></b>
        </div>
      </div>
    </button>
  );
}
