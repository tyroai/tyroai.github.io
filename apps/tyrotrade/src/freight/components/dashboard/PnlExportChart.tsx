import * as React from "react";
import {
  ResponsiveContainer,
  ComposedChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  ReferenceLine,
  Tooltip,
} from "recharts";
import { HugeiconsIcon } from "@hugeicons/react";
import ChartBarBigIcon from "@hugeicons/core-free-icons/ChartBarBigIcon";
import Clock01Icon from "@hugeicons/core-free-icons/Clock01Icon";
import { ArrowRight } from "@/freight/icons";
import { useReducedMotion } from "motion/react";
import { BentoTile } from "./BentoTile";
import { TONE_FORECAST } from "@/freight/components/details/AccentIconBadge";
import {
  useBrandAccent,
  useResolvedBrandAccent,
  resolveBrandVar,
} from "@/freight/hooks/useBrandAccent";
import { PnlDetailDrawer } from "@/freight/components/dashboard/PnlDetailDrawer";
import { buildPnlPoints, pnlTotals, type Point } from "@/freight/components/dashboard/pnlPoint";
import { fyMonthRange, latestPnlYear } from "@/freight/components/dashboard/pnlYear";
import { useLocale } from "@/hooks/useLocale";
import {
  formatAccountingCurrency,
  formatCompactCurrency,
  formatCurrency,
  formatNumber,
} from "@/freight/lib/format";
import { cn } from "@/lib/utils";
import { usePnlScope } from "@/freight/data/pnlScope";
import {
  type BudgetPnlMonth,
  type RealizedPnlMonth,
} from "@/freight/data/pnlExports";


export function PnlExportChart({
  fy,
  onSelectFy,
  span,
}: {
  fy: string;
  onSelectFy?: (fy: string) => void;
  span?: string;
}) {
  const { t, locale } = useLocale();
  const accent = useResolvedBrandAccent();
  const [detailOpen, setDetailOpen] = React.useState(false);
  const pendingMonth = React.useRef<string | null>(null);
  const [focusMonth, setFocusMonth] = React.useState<string | null>(null);
  const reduceMotion = useReducedMotion();

  const openDetail = React.useCallback((month: string | null) => {
    setFocusMonth(month);
    setDetailOpen(true);
  }, []);
  const handleCardClick = React.useCallback(() => {
    openDetail(pendingMonth.current);
    pendingMonth.current = null;
  }, [openDetail]);

  const colors = React.useMemo(
    () => ({
      pos: resolveBrandVar("--series-realized", "#10b981"),
      neg: resolveBrandVar("--series-realized-neg", "#be123c"),
      budgetPos: resolveBrandVar("--series-projected", accent.via),
      budgetNeg: resolveBrandVar("--series-projected-neg", "#f43f5e"),
    }),
    [accent]
  );

  const { data: PNL, status } = usePnlScope(), year = PNL[fy];
  const yearMissing = status === "ready" && !year;
  const budgetMissing = false;
  const pending = status !== "ready" ? { title: t(`dash.pnl.${status}Title`), note: t(`dash.pnl.${status}Note`) } : yearMissing
    ? {
        title: t("dash.pnl.pendingYearTitle").replace("{fy}", fy),
        note: t("dash.pnl.pendingYear").replace("{fy}", fy),
      }
    : budgetMissing
      ? {
          title: t("dash.pnl.pendingBudgetTitle").replace("{fy}", fy),
          note: t("dash.pnl.pendingBudget").replace("{fy}", fy),
        }
      : null;
  const jumpTo = React.useMemo(
    () => (yearMissing || budgetMissing ? latestPnlYear(PNL, fy, !yearMissing) : null),
    [yearMissing, budgetMissing, fy, PNL],
  );

  const fyRange = React.useMemo(() => fyMonthRange(fy, locale), [fy, locale]);

  const plotRef = React.useRef<HTMLDivElement>(null);
  const [plotW, setPlotW] = React.useState(0);
  React.useEffect(() => {
    const el = plotRef.current;
    if (!el || typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(([e]) => setPlotW(e.contentRect.width));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const points = React.useMemo<Point[]>(() => buildPnlPoints(year, locale), [year, locale]);

  const AXIS_W = 56;
  const CAT_GAP = 0.26;
  const BAR_GAP = 2;
  const BAR_MAX = 15.75;
  const BAR_MIN = 7;
  const barSize = React.useMemo(() => {
    const n = points.length;
    if (plotW <= 0 || n === 0) return 10.5;
    const band = (plotW - AXIS_W) / n;
    const usable = band * (1 - CAT_GAP);
    const fit = (usable - BAR_GAP) / 2;
    const rounded = Math.floor(fit * 2) / 2;
    return Math.max(BAR_MIN, Math.min(BAR_MAX, rounded));
  }, [plotW, points.length]);

  const totals = React.useMemo(() => pnlTotals(points), [points]);
  const hasBudgetSeries = points.some((p) => p.budgetPl !== null);

  return (
    <BentoTile
      title={t("dash.monthly.title")}
      subtitle={`${fy} · ${t("dash.pnl.scopeNote")}`}
      icon={ChartBarBigIcon}
      iconTone={TONE_FORECAST}
      interactive={false}
      span={span}
      className={pending ? undefined : "bento-clickable"}
      onClick={pending ? undefined : handleCardClick}
      headerAction={
        pending ? undefined : (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              openDetail(null);
            }}
            aria-label={t("dash.pnl.detailOpenAria")}
            aria-haspopup="dialog"
            aria-expanded={detailOpen}
            className="inline-flex h-7 shrink-0 items-center gap-1 rounded-full border border-[var(--plane-line)] bg-foreground/[0.02] px-2.5 text-[0.6875rem] font-semibold text-muted-foreground outline-none transition-colors hover:bg-foreground/[0.06] hover:text-foreground focus-visible:ring-2 focus-visible:ring-brand/40 [@media(pointer:coarse)]:h-9 [@media(pointer:coarse)]:px-3"
          >
            {t("dash.pnl.viewDetail")}
            <ArrowRight className="size-3.5" />
          </button>
        )
      }
    >
      <div className="flex h-full min-h-[16.25rem] flex-col gap-2">
        <div className="flex flex-wrap items-center justify-between gap-3">
          {
}
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
            {
}
            {hasBudgetSeries && (
              <SeriesTotal
                color={colors.budgetPos}
                label={t("dash.pnl.tabBudget")}
                value={totals.budget}
              />
            )}
            <SeriesTotal
              color={colors.pos}
              label={t("dash.pnl.tabRealized")}
              value={totals.realized}
            />
          </div>
        </div>

        {pending ? (
          <PendingSkeleton
            title={pending.title}
            note={pending.note}
            range={fyRange}
            jumpTo={jumpTo}
            onJump={onSelectFy}
          />
        ) : (
          <div ref={plotRef} className="min-h-[12.5rem] flex-1">
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart
                data={points}
                margin={{ top: 8, right: 4, bottom: 0, left: 0 }}
                barGap={2}
                barCategoryGap="26%"
                onClick={(state: unknown) => {
                  const i = (state as { activeTooltipIndex?: number } | undefined)
                    ?.activeTooltipIndex;
                  pendingMonth.current =
                    typeof i === "number" && points[i] ? points[i].monthKey : null;
                }}
              >
                <CartesianGrid vertical={false} stroke="currentColor" strokeOpacity={0.08} />
                <XAxis
                  dataKey="axisLabel"
                  interval="preserveStartEnd"
                  minTickGap={4}
                  tickMargin={6}
                  padding={{ left: 4, right: 4 }}
                  tick={{ fontSize: 10, fill: "currentColor", opacity: 0.6 }}
                  tickLine={false}
                  axisLine={false}
                />
                <YAxis
                  width={52}
                  tick={{ fontSize: 9, fill: "currentColor", opacity: 0.55 }}
                  tickLine={false}
                  axisLine={false}
                  tickFormatter={(v: number) => formatCompactCurrency(Number(v))}
                />
                <ReferenceLine y={0} stroke="currentColor" strokeOpacity={0.25} />
                <Tooltip
                  cursor={{ fill: "currentColor", fillOpacity: 0.06 }}
                  offset={12}
                  isAnimationActive={false}
                  wrapperStyle={{ outline: "none", zIndex: 30 }}
                  content={<PnlTooltip colors={colors} hasBudgetSeries={hasBudgetSeries} />}
                />
                {
}
                {hasBudgetSeries && (
                  <Bar
                    dataKey="budgetPl"
                    fill={colors.budgetPos}
                    fillOpacity={0.55}
                    radius={[2, 2, 0, 0]}
                    barSize={barSize}
                    isAnimationActive={!reduceMotion}
                  />
                )}
                <Bar
                  dataKey="realizedPl"
                  fill={colors.pos}
                  radius={[2, 2, 0, 0]}
                  barSize={barSize}
                  isAnimationActive={!reduceMotion}
                />
              </ComposedChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>

      <PnlDetailDrawer
        open={detailOpen}
        onOpenChange={setDetailOpen}
        fy={fy}
        points={points}
        hasBudget={hasBudgetSeries}
        focusMonthKey={focusMonth}
        colors={{ pos: colors.pos, budgetPos: colors.budgetPos }}
      />
    </BentoTile>
  );
}

function SeriesTotal({
  color,
  label,
  value,
}: {
  color: string;
  label: string;
  value: number;
}) {
  return (
    <span className="inline-flex items-center gap-1.5">
      {
}
      <span
        aria-hidden
        className="h-2.5 w-2 shrink-0 rounded-[0.125rem]"
        style={{ background: color }}
      />
      <span className="text-[0.6875rem] text-muted-foreground">{label}</span>
      <span className="text-[0.6875rem] font-semibold tabular-nums" style={{ color }}>
        {formatCurrency(value, "USD", { maximumFractionDigits: 0 })}
      </span>
    </span>
  );
}

const SKELETON_CELLS = [3, 4, 3, 2];

const FADE_MASK =
  "radial-gradient(ellipse 62% 58% at 50% 46%, transparent 35%, black 78%)";

function PendingSkeleton({
  title,
  note,
  range,
  jumpTo,
  onJump,
}: {
  title: string;
  note: string;
  range: string;
  jumpTo?: string | null;
  onJump?: (fy: string) => void;
}) {
  const { t, locale } = useLocale();
  const accent = useBrandAccent();
  const reduceMotion = useReducedMotion();
  const months = React.useMemo(
    () =>
      Array.from({ length: 12 }, (_, i) => {
        const d = new Date(2000, (6 + i) % 12, 1);
        return new Intl.DateTimeFormat(locale, { month: "short" }).format(d);
      }),
    [locale]
  );
  const pulse = reduceMotion ? "" : "animate-pulse";

  return (
    <div className="relative flex-1 min-h-[13.125rem]">
      {
}
      <div
        className="absolute inset-0 flex flex-col gap-1.5"
        style={{ maskImage: FADE_MASK, WebkitMaskImage: FADE_MASK }}
        aria-hidden
      >
        {months.slice(0, 8).map((m, i) => (
          <div key={i} className="flex-1 min-h-0 flex items-center gap-3">
            <span className="text-[0.625rem] text-muted-foreground/40 w-10 shrink-0">
              {m}
            </span>
            {SKELETON_CELLS.map((w, j) => (
              <div
                key={j}
                className={cn("h-2.5 rounded bg-foreground/[0.07]", pulse)}
                style={{ flex: w, animationDelay: `${(i * 4 + j) * 45}ms` }}
              />
            ))}
          </div>
        ))}
      </div>

      {
}
      <div className="absolute inset-0 grid place-items-center px-6">
        <div className="flex flex-col items-center text-center max-w-[21.25rem]">
          <HugeiconsIcon
            icon={Clock01Icon}
            size={24}
            strokeWidth={1.75}
            style={{ color: accent.solid }}
            className="opacity-80"
          />
          <p className="mt-3 text-[0.9375rem] font-semibold text-foreground leading-snug">
            {title}
          </p>
          <p className="mt-1.5 text-[0.78125rem] text-muted-foreground leading-relaxed text-balance">
            {note}
          </p>
          <p className="mt-2.5 text-[0.6875rem] tabular-nums text-muted-foreground/55 tracking-wide">
            {range}
          </p>
          {jumpTo && onJump && (
            <button
              type="button"
              onClick={() => onJump(jumpTo)}
              className={cn(
                "group/jump mt-4 inline-flex items-center gap-1.5 h-9 rounded-full px-4",
                "border border-border/70 bg-background/50 backdrop-blur-sm",
                "text-[0.78125rem] font-semibold",
                "transition-colors duration-200 hover:bg-foreground/[0.05]",
                "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40"
              )}
              style={{ color: accent.solid }}
            >
              {t("dash.pnl.jumpTo").replace("{fy}", jumpTo)}
              <ArrowRight className="size-3.5 transition-transform duration-200 group-hover/jump:translate-x-0.5" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

interface TooltipProps {
  active?: boolean;
  payload?: Array<{ payload: Point }>;
  colors: { pos: string; budgetPos: string };
  hasBudgetSeries: boolean;
}

function PnlTooltip({ active, payload, colors, hasBudgetSeries }: TooltipProps) {
  const { t, locale } = useLocale();
  if (!active || !payload || payload.length === 0) return null;
  const p = payload[0].payload;
  const acct = (v: number) =>
    formatAccountingCurrency(v, "USD", { maximumFractionDigits: 0 });
  const both = !!p.realized && !!p.budget;
  const delta = both ? p.realized!.plUsd - p.budget!.netPlUsd : 0;

  return (
    <div
      role="tooltip"
      className="w-[16.75rem] overflow-hidden rounded-xl border border-[var(--plane-line)] bg-popover shadow-lg"
    >
      { }
      <div className="flex items-baseline justify-between gap-3 border-b border-[var(--plane-line)] bg-foreground/[0.04] px-3 py-1.5">
        <span className="text-[0.71875rem] font-bold text-foreground">{p.monthLabel}</span>
        {both && (
          <span className="flex items-baseline gap-1">
            <span
              lang={locale}
              className="text-[0.5625rem] font-bold uppercase tracking-[0.1em] text-muted-foreground"
            >
              {t("dash.pnl.variance")}
            </span>
            <span
              className="text-[0.6875rem] font-bold tabular-nums"
              style={{ color: delta < 0 ? "var(--pl-neg)" : "var(--pl-pos)" }}
            >
              {acct(delta)}
            </span>
          </span>
        )}
      </div>

      {
}
      {p.budget ? (
        <section
          className="border-l-[0.1875rem] px-3 py-2"
          style={{ borderLeftColor: colors.budgetPos }}
        >
          <TipHead
            color={colors.budgetPos}
            label={t("dash.pnl.tabBudget")}
            value={acct(p.budget.netPlUsd)}
            negative={p.budget.netPlUsd < 0}
            locale={locale}
          />
          <dl className="grid grid-cols-[1fr_auto] gap-x-3 gap-y-[0.1875rem] text-[0.6875rem]">
            <TipRow label={t("dash.pnl.budgetAmount")} value={acct(p.budget.budgetAmountUsd)} />
            <TipRow
              label={t("dash.pnl.qty")}
              value={`${formatNumber(p.budget.budgetQtyTons, 0)} t`}
            />
          </dl>
        </section>
      ) : (
        hasBudgetSeries && (
          <div className="border-b border-[var(--plane-line)] bg-foreground/[0.03] px-3 py-2 text-[0.65625rem] text-foreground/[0.55]">
            {t("dash.pnl.noMonthBudget")}
          </div>
        )
      )}

      { }
      {p.realized && (
        <section className="border-l-[0.1875rem] border-t border-t-[var(--plane-line)] bg-foreground/[0.03] px-3 py-2" style={{ borderLeftColor: colors.pos }}>
          {
}
          <TipHead
            color={colors.pos}
            label={
              p.usesNetPl
                ? `${t("dash.pnl.tabRealized")} · ${t("dash.pnl.realizedNetPl")}`
                : t("dash.pnl.tabRealized")
            }
            value={acct(p.realizedPl ?? p.realized.plUsd)}
            negative={(p.realizedPl ?? p.realized.plUsd) < 0}
            locale={locale}
          />
          <dl className="grid grid-cols-[1fr_auto] gap-x-3 gap-y-[0.1875rem] text-[0.6875rem]">
            <TipRow label={t("dash.pnl.revenue")} value={acct(p.realized.revenueUsd)} />
            <TipRow
              label={t("dash.pnl.qty")}
              value={`${formatNumber(p.realized.qtyTons, 0)} t`}
            />
            {
}
            {p.usesNetPl && (
              <TipRow label={t("dash.pnl.pl")} value={acct(p.realized.plUsd)} />
            )}
            <TipRow label={t("dash.pnl.fixCost")} value={acct(p.realized.fixCostUsd)} />
            <TipRow label={t("dash.pnl.ebitda")} value={acct(p.realized.ebitdaUsd)} />
            {
}
            {p.realized.netPlUsd !== null && !p.usesNetPl && (
              <TipRow label={t("dash.pnl.realizedNetPl")} value={acct(p.realized.netPlUsd)} />
            )}
          </dl>
        </section>
      )}
    </div>
  );
}

function TipHead({
  color,
  label,
  value,
  negative,
  locale,
}: {
  color: string;
  label: string;
  value: string;
  negative: boolean;
  locale: string;
}) {
  return (
    <div className="mb-1.5 flex items-center gap-2">
      <span aria-hidden className="h-2.5 w-2 shrink-0 rounded-[0.125rem]" style={{ background: color }} />
      <span
        lang={locale}
        className="text-[0.59375rem] font-bold uppercase tracking-[0.12em] text-muted-foreground"
      >
        {label}
      </span>
      <span
        className="ml-auto text-[0.75rem] font-bold tabular-nums"
        style={negative ? { color: "var(--pl-neg)" } : undefined}
      >
        {value}
      </span>
    </div>
  );
}

function TipRow({ label, value }: { label: string; value: string }) {
  return (
    <>
      <dt className="truncate text-muted-foreground">{label}</dt>
      <dd className="tabular-nums text-foreground/[0.78]">{value}</dd>
    </>
  );
}
