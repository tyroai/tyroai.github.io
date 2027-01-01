import * as React from "react";
import { motion, useReducedMotion } from "motion/react";
import {
  TrendingDown,
  TrendingUp,
  Minus,
  Loader2,
  ChevronRight,
} from "@/freight/icons";
import { HugeiconsIcon } from "@hugeicons/react";
import BalanceScaleIcon from "@hugeicons/core-free-icons/BalanceScaleIcon";
import { cn } from "@/lib/utils";
import { GlassPanel } from "@/freight/components/glass/GlassPanel";
import { AccentIconBadge, TONE_EXPENSE } from "./AccentIconBadge";
import {
  formatCompactCurrency,
  formatCurrency,
  formatNumber,
} from "@/freight/lib/format";
import { selectEstimateTotal } from "@/freight/lib/selectors/project";
import { useProjectExpenseLines } from "@/freight/hooks/useProjectExpenseLines";
import { ExpenseComparisonSheet } from "./ExpenseComparisonSheet";
import { useLocale } from "@/hooks/useLocale";
import type { Project } from "@/freight/lib/dataverse/entities";
import { realizedExpenseLines, sumUsd } from "@/freight/lib/selectors/voyageFigures";

interface Props {
  project: Project;
}

function fmtMoney(usd: number): string {
  return Math.abs(usd) < 1_000_000
    ? formatCurrency(usd, "USD", { maximumFractionDigits: 0 })
    : formatCompactCurrency(usd, "USD");
}

export function ExpectedRealizedExpenseCard({ project }: Props) {
  const { t } = useLocale();
  const { locale: lang } = useLocale();
  const reduceMotion = useReducedMotion();
  const expenseLineQuery = useProjectExpenseLines(project.projectNo);
  const isFetching = expenseLineQuery.isFetching;
  const [detailOpen, setDetailOpen] = React.useState(false);

  const expectedUsd = selectEstimateTotal(project);

  const realized = React.useMemo(() => {
    const lines = realizedExpenseLines(expenseLineQuery.rows);
    return { usdTotal: sumUsd(lines), rowCount: lines.length };
  }, [expenseLineQuery.rows]);

  const hasExpected = expectedUsd > 0;
  const hasRealized = realized.rowCount > 0;
  const variance = realized.usdTotal - expectedUsd;
  const ratioPct = hasExpected ? (realized.usdTotal / expectedUsd) * 100 : null;
  const variancePct =
    hasExpected && hasRealized ? (variance / expectedUsd) * 100 : null;

  const scaleMax = Math.max(expectedUsd, realized.usdTotal, 1);
  const realizedW = hasRealized ? (realized.usdTotal / scaleMax) * 100 : 0;
  const expectedW = hasExpected ? (expectedUsd / scaleMax) * 100 : 0;

  const tone = pickTone(hasExpected, hasRealized, variance, t);
  const VarIcon = tone.Icon;

  return (
    <>
    <GlassPanel
      tone="default"
      role="button"
      tabIndex={0}
      title={t("proj.expense.cardTrigger")}
      onClick={() => setDetailOpen(true)}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          setDetailOpen(true);
        }
      }}
      className="rounded-2xl group cursor-pointer transition-transform duration-200 hover:-translate-y-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50"
    >
      <div className="p-4">
        { }
        <div className="flex items-start gap-2.5 mb-3.5">
          <AccentIconBadge size="sm" tone={TONE_EXPENSE}>
            <HugeiconsIcon icon={BalanceScaleIcon} size={16} strokeWidth={2} />
          </AccentIconBadge>
          <div className="min-w-0 flex-1">
            <div className="text-[0.625rem] uppercase tracking-wider text-muted-foreground">
              {t("proj.expense.eyebrow")}
            </div>
            <div className="text-[0.8125rem] font-semibold leading-snug">
              {t("proj.expense.title")}
            </div>
          </div>
          { }
          <ChevronRight
            aria-hidden
            className="size-4 shrink-0 mt-1 text-muted-foreground/40 group-hover:text-muted-foreground group-hover:translate-x-0.5 transition-all"
            strokeWidth={2.25}
          />
        </div>

        {
}
        <div className="relative">
          <div
            className={cn(
              "transition-[filter,opacity] duration-300 ease-out",
              isFetching &&
                "blur-[2.5px] opacity-50 pointer-events-none select-none"
            )}
            aria-busy={isFetching || undefined}
          >
            { }
            <div className="flex items-center gap-4">
          <div className="flex-1 min-w-0 space-y-3">
            <BarRow
              label={t("proj.expense.realized")}
              lang={lang}
              widthPct={realizedW}
              fill={tone.solid}
              value={
                hasRealized
                  ? fmtMoney(realized.usdTotal)
                  : isFetching
                    ? "…"
                    : "$0"
              }
              valueTone={tone.text}
              reduceMotion={!!reduceMotion}
              tooltip={
                hasRealized ? formatCurrency(realized.usdTotal, "USD") : undefined
              }
            />
            <BarRow
              label={t("proj.expense.planned")}
              lang={lang}
              widthPct={expectedW}
              fill="color-mix(in oklab, var(--pl-neutral) 55%, transparent)"
              value={hasExpected ? fmtMoney(expectedUsd) : "—"}
              valueTone="var(--pl-neutral)"
              reduceMotion={!!reduceMotion}
              tooltip={
                hasExpected ? formatCurrency(expectedUsd, "USD") : undefined
              }
            />
          </div>

          <RatioDonut
            pct={ratioPct}
            color={tone.solid}
            textColor={tone.text}
            title={
              ratioPct != null
                ? t("proj.expense.ratioTitle").replace(
                    "{pct}",
                    formatNumber(ratioPct, 1)
                  )
                : undefined
            }
          />
        </div>

        { }
        <div
          className="mt-3.5 flex items-center justify-between gap-2 px-3 py-2 rounded-xl"
          style={{
            backgroundColor: tone.bg,
            boxShadow: `inset 0 0 0 1px ${tone.ring}`,
            color: tone.text,
          }}
          title={
            hasExpected && hasRealized
              ? t("proj.expense.varianceTitle")
                  .replace("{est}", formatCurrency(expectedUsd, "USD"))
                  .replace("{real}", formatCurrency(realized.usdTotal, "USD"))
                  .replace(
                    "{delta}",
                    `${variance >= 0 ? "+" : ""}${formatCurrency(variance, "USD")}`
                  )
              : undefined
          }
        >
          <span className="flex items-center gap-1.5 text-[0.6875rem] font-semibold uppercase tracking-wider">
            <VarIcon className="size-3.5" strokeWidth={2.5} />
            {tone.label}
          </span>
          {hasExpected && hasRealized && (
            <span className="text-[0.8125rem] font-bold tabular-nums">
              {variance >= 0 ? "+" : "−"}
              {fmtMoney(Math.abs(variance))}
              {variancePct != null && (
                <span className="text-[0.71875rem] font-semibold opacity-80 ml-1.5">
                  ({variance >= 0 ? "+" : "−"}
                  {formatNumber(Math.abs(variancePct), 1)}%)
                </span>
              )}
            </span>
          )}
        </div>

        {realized.rowCount > 0 && (
          <div className="text-[0.625rem] text-muted-foreground mt-2 italic">
            {realized.rowCount} {t("proj.expense.recordsSuffix")}
          </div>
        )}
          </div>

          {
}
          <div
            className={cn(
              "absolute inset-0 grid place-items-center transition-opacity duration-300 pointer-events-none",
              isFetching ? "opacity-100" : "opacity-0"
            )}
          >
            { }
            <span
              className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-popover/75 backdrop-blur-md ring-1 ring-foreground/10 text-[0.6875rem] font-medium text-muted-foreground"
              style={{
                boxShadow:
                  "0 4px 14px -6px color-mix(in oklab, var(--foreground) 25%, transparent)",
              }}
            >
              <Loader2
                className="size-3.5 animate-spin"
                style={{ color: tone.solid }}
              />
              {t("proj.expense.updating")}
            </span>
          </div>
        </div>
      </div>
    </GlassPanel>

    {
}
    <ExpenseComparisonSheet
      open={detailOpen}
      onOpenChange={setDetailOpen}
      project={project}
      realizedRows={expenseLineQuery.rows}
      expectedUsd={expectedUsd}
      realizedUsd={realized.usdTotal}
    />
    </>
  );
}


interface ExpTone {
  solid: string;
  text: string;
  bg: string;
  ring: string;
  Icon: typeof Minus;
  label: string;
}

function pickTone(
  hasExpected: boolean,
  hasRealized: boolean,
  variance: number,
  t: (key: string) => string
): ExpTone {
  const slate: ExpTone = {
    solid: "var(--pl-neutral)",
    text: "var(--pl-neutral)",
    bg: "color-mix(in oklab, var(--pl-neutral) 12%, transparent)",
    ring: "color-mix(in oklab, var(--pl-neutral) 30%, transparent)",
    Icon: Minus,
    label: !hasRealized
      ? hasExpected
        ? t("proj.expense.noRealizedYet")
        : t("proj.expense.noData")
      : t("proj.expense.noEstimate"),
  };
  if (!hasExpected || !hasRealized) return slate;
  if (variance < 0)
    return {
      solid: "var(--pl-pos)",
      text: "var(--pl-pos)",
      bg: "color-mix(in oklab, var(--pl-pos) 12%, transparent)",
      ring: "color-mix(in oklab, var(--pl-pos) 30%, transparent)",
      Icon: TrendingDown,
      label: t("proj.expense.underBudget"),
    };
  if (variance > 0)
    return {
      solid: "var(--pl-neg)",
      text: "var(--pl-neg)",
      bg: "color-mix(in oklab, var(--pl-neg) 12%, transparent)",
      ring: "color-mix(in oklab, var(--pl-neg) 30%, transparent)",
      Icon: TrendingUp,
      label: t("proj.expense.overBudget"),
    };
  return { ...slate, Icon: Minus, label: t("proj.expense.onTarget") };
}


function BarRow({
  label,
  lang,
  widthPct,
  fill,
  value,
  valueTone,
  tooltip,
  reduceMotion,
}: {
  label: string;
  lang: string;
  widthPct: number;
  fill: string;
  value: string;
  valueTone: string;
  tooltip?: string;
  reduceMotion: boolean;
}) {
  return (
    <div className="flex items-center gap-2.5 min-w-0" title={tooltip}>
      <span
        lang={lang}
        className="w-[4.625rem] shrink-0 text-[0.59375rem] uppercase tracking-wider text-muted-foreground"
      >
        {label}
      </span>
      <div
        className="flex-1 h-2.5 rounded-full overflow-hidden"
        style={{
          background: "color-mix(in oklab, var(--foreground) 6%, transparent)",
          boxShadow:
            "inset 0 1px 1px 0 color-mix(in oklab, var(--foreground) 8%, transparent), inset 0 -1px 0 0 color-mix(in oklab, var(--background) 60%, transparent)",
        }}
      >
        <motion.div
          className="h-full rounded-full"
          initial={reduceMotion ? false : { width: 0 }}
          animate={{ width: `${Math.max(0, Math.min(100, widthPct))}%` }}
          transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
          style={{
            background: `linear-gradient(90deg, ${fill} 0%, color-mix(in oklab, ${fill} 80%, var(--background) 20%) 100%)`,
            boxShadow:
              "inset 0 1px 0 0 color-mix(in oklab, var(--background) 35%, transparent)",
          }}
        />
      </div>
      <span
        className="min-w-[3.5rem] shrink-0 text-right text-[0.78125rem] font-bold tabular-nums"
        style={{ color: valueTone }}
      >
        {value}
      </span>
    </div>
  );
}


function ratioLabel(pct: number | null): string {
  if (pct == null) return "—";
  if (Math.abs(pct) >= 1000) return `${pct < 0 ? "−" : ""}%999+`;
  return `%${Math.round(pct)}`;
}

function RatioDonut({
  pct,
  color,
  textColor,
  title,
}: {
  pct: number | null;
  color: string;
  textColor: string;
  title?: string;
}) {
  const SIZE = 78;
  const R = 30;
  const STROKE = 9;
  const C = 2 * Math.PI * R;
  const DOMAIN = 150;
  const frac = pct == null ? 0 : Math.max(0, Math.min(1, pct / DOMAIN));
  const dash = frac * C;

  return (
    <div
      className="relative shrink-0 grid place-items-center"
      style={{ width: SIZE, height: SIZE }}
      title={title}
    >
      <svg width={SIZE} height={SIZE} viewBox={`0 0 ${SIZE} ${SIZE}`}>
        {
}
        <circle
          cx={SIZE / 2}
          cy={SIZE / 2}
          r={R}
          fill="none"
          style={{
            stroke: "color-mix(in oklab, var(--foreground) 8%, transparent)",
          }}
          strokeWidth={STROKE}
        />
        { }
        {pct != null && (
          <motion.circle
            cx={SIZE / 2}
            cy={SIZE / 2}
            r={R}
            fill="none"
            style={{ stroke: color }}
            strokeWidth={STROKE}
            strokeLinecap="round"
            transform={`rotate(-90 ${SIZE / 2} ${SIZE / 2})`}
            strokeDasharray={`${dash} ${C}`}
            initial={{ strokeDasharray: `0 ${C}` }}
            animate={{ strokeDasharray: `${dash} ${C}` }}
            transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
          />
        )}
      </svg>
      <div className="absolute inset-0 grid place-items-center">
        <span
          className="text-[0.8125rem] font-bold tabular-nums leading-none px-1 text-center"
          style={{
            color:
              pct != null
                ? textColor
                : "color-mix(in oklab, var(--pl-neutral) 70%, transparent)",
          }}
        >
          {ratioLabel(pct)}
        </span>
      </div>
    </div>
  );
}
