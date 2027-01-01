import * as React from "react";
import { Loader2 } from "@/freight/icons";
import ChartLineData01Icon from "@hugeicons/core-free-icons/ChartLineData01Icon";
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
} from "recharts";
import { BentoTile } from "../BentoTile";
import { AnimatedNumber } from "../AnimatedNumber";
import { useResolvedBrandAccent } from "@/freight/hooks/useBrandAccent";
import { useLocale } from "@/hooks/useLocale";
import { TONE_FORECAST } from "@/freight/components/details/AccentIconBadge";
import type { FinancialYear } from "@/freight/lib/dashboard/financialPeriod";
import { formatCompactCurrency } from "@/freight/lib/format";
import type { Project } from "@/freight/lib/dataverse/entities";
import type { ComponentProps } from "react";
import { usePeriodPerformance } from "@/freight/hooks/usePeriodPerformance";
import { useEmCard } from "@/freight/hooks/useEmCard";
import { LockedCard } from "@/freight/components/overview/LockedCard";

interface PeriodPerformanceTileProps {
  projects: Project[];
  now?: Date;
  fy?: FinancialYear;
  span?: string;
  rowSpan?: string;
  onClick?: () => void;
  realizedPL?: number | null;
  realizedMarginPct?: number | null;
  realizedContributingCount?: number;
  realizedFetching?: boolean;
  forecast?: { qtyTons: number; plUsd: number };
}

function PeriodPerformanceTileInner({
  projects,
  now = new Date(),
  fy,
  span,
  rowSpan,
  onClick,
  realizedPL = null,
  realizedContributingCount = 0,
  realizedFetching = false,
  forecast,
}: PeriodPerformanceTileProps) {
  const accent = useResolvedBrandAccent();
  const { t } = useLocale();

  const {
    totalProjects, estTonnage, realizedTonnage, estPL, realizedPLValue, hasRealizedPL,
    usingExport, exportMonths, pnlLoading, contributingCount, sparkline,
  } = usePeriodPerformance({ projects, now, fy, realizedPL, realizedContributingCount, forecast });

  const plColor = (v: number) =>
    v > 0 ? "var(--pl-pos)" : v < 0 ? "var(--pl-neg)" : "var(--pl-neutral)";

  return (
    <BentoTile
      title={t("dash.tile.period.title")}
      subtitle={
        usingExport
          ? `${t("dash.tile.period.subtitle")} · ${t("dash.monthly.title")}`
          : t("dash.tile.period.subtitle")
      }
      icon={ChartLineData01Icon}
      iconTone={TONE_FORECAST}
      span={span}
      rowSpan={rowSpan}
      onClick={onClick}
    >
      <div className="@container flex flex-col gap-2 h-full">
        {
}
        <div className="grid grid-cols-2 @sm:grid-cols-3 @xl:grid-cols-5 gap-2.5">
          <KPI
            label={t("dash.tile.period.projectCount")}
            tooltip={t("dash.tile.period.projectCountTip")}
            value={
              <span className="text-[1.3125rem] font-semibold leading-none tracking-tight">
                <AnimatedNumber value={totalProjects} preset="count" />
              </span>
            }
          />
          <KPI
            label={t("dash.tile.period.estTonnage")}
            tooltip={t("dash.tile.period.estTonnageTip")}
            value={
              <span className="text-[1.3125rem] font-semibold leading-none tracking-tight">
                <AnimatedNumber value={estTonnage} preset="tons" />
              </span>
            }
          />
          <KPI
            label={t("dash.tile.period.realTonnage")}
            tooltip={t(usingExport ? "dash.tile.period.realTonnageTipExport" : "dash.tile.period.realTonnageTip")}
            value={
              <span className="text-[1.3125rem] font-semibold leading-none tracking-tight">
                <AnimatedNumber value={realizedTonnage} preset="tons" />
              </span>
            }
          />
          <KPI
            label={t("dash.tile.period.estPnl")}
            tooltip={t("dash.tile.period.estPnlTip")}
            value={
              <span
                className="text-[1.3125rem] font-semibold leading-none tracking-tight"
                style={{ color: plColor(estPL) }}
              >
                <AnimatedNumber value={estPL} preset="currency" currency="USD" />
              </span>
            }
          />
          <KPI
            label={t("dash.tile.period.realPnl")}
            tooltip={
              usingExport
                ? t("dash.tile.period.realPnlTipExport").replace(
                    "{count}",
                    String(exportMonths)
                  )
                : t("dash.tile.period.realPnlTip").replace(
                    "{count}",
                    String(contributingCount)
                  )
            }
            value={
              hasRealizedPL ? (
                <span
                  className="text-[1.3125rem] font-semibold leading-none tracking-tight"
                  style={{ color: plColor(realizedPLValue as number) }}
                >
                  <AnimatedNumber
                    value={realizedPLValue as number}
                    preset="currency"
                    currency="USD"
                  />
                </span>
              ) : realizedFetching || pnlLoading ? (
                <span className="inline-flex items-center gap-2 whitespace-nowrap self-center">
                  <Loader2
                    className="size-5 animate-spin"
                    style={{ color: "var(--series-realized)" }}
                  />
                  <span className="text-[0.71875rem] font-medium text-muted-foreground">
                    {t("dash.monthly.computing")}
                  </span>
                </span>
              ) : (
                <span className="text-[1.3125rem] font-semibold leading-none tracking-tight text-muted-foreground/50">
                  —
                </span>
              )
            }
          />
        </div>

        { }
        <div className="flex-1 min-h-[3.5rem] relative">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart
              data={sparkline}
              margin={{ top: 6, right: 4, bottom: 0, left: 4 }}
            >
              <defs>
                <linearGradient id="ppt-spark" x1="0" y1="0" x2="0" y2="1">
                  <stop
                    offset="0%"
                    stopColor={accent.solid}
                    stopOpacity={0.45}
                  />
                  <stop
                    offset="100%"
                    stopColor={accent.solid}
                    stopOpacity={0}
                  />
                </linearGradient>
              </defs>
              <XAxis
                dataKey="monthLabel"
                tick={{ fontSize: 9, fill: "currentColor", opacity: 0.55 }}
                tickLine={false}
                axisLine={false}
                interval="preserveStartEnd"
              />
              <YAxis hide />
              <Tooltip
                cursor={{ stroke: accent.solid, strokeOpacity: 0.3 }}
                contentStyle={{
                  background: "color-mix(in oklab, var(--popover) 96%, transparent)",
                  color: "var(--popover-foreground)",
                  border: "1px solid var(--border)",
                  borderRadius: 8,
                  padding: "6px 10px",
                  fontSize: 11,
                  boxShadow:
                    "0 8px 24px -8px color-mix(in oklab, var(--foreground) 18%, transparent)",
                }}
                labelStyle={{
                  fontWeight: 600,
                  color: "var(--popover-foreground)",
                  marginBottom: 2,
                }}
                formatter={(v) =>
                  usingExport
                    ? [
                        formatCompactCurrency(Number(v ?? 0), "USD"),
                        t("dash.tile.period.realPnl"),
                      ]
                    : [
                        t("dash.tile.period.sparkOpened").replace(
                          "{count}",
                          String(Number(v ?? 0))
                        ),
                        t("dash.tile.period.sparkUnit"),
                      ]
                }
                labelFormatter={(l) =>
                  t("dash.tile.period.sparkMonth").replace("{month}", String(l))
                }
              />
              <Area
                type="monotone"
                dataKey="value"
                stroke={accent.solid}
                strokeWidth={1.5}
                fill="url(#ppt-spark)"
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>
    </BentoTile>
  );
}

function KPI({
  label,
  tooltip,
  value,
}: {
  label: string;
  tooltip?: string;
  value: React.ReactNode;
}) {
  return (
    <div className="flex flex-col gap-1 min-w-0 h-full" title={tooltip}>
      <div className="text-[0.625rem] uppercase tracking-wider text-muted-foreground/85 leading-tight">
        {label}
      </div>
      <div className="mt-auto min-h-[1.625rem] flex items-baseline">{value}</div>
    </div>
  );
}

export function PeriodPerformanceTile(props: ComponentProps<typeof PeriodPerformanceTileInner>) {
  return useEmCard("period") ? <PeriodPerformanceTileInner {...props} /> : <LockedCard titleKey="dash.locked.period" />;
}
