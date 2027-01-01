import * as React from "react";
import { ChevronRight } from "@/freight/icons";
import { GlassPanel } from "@/freight/components/glass/GlassPanel";
import { AccentIconBadge } from "./AccentIconBadge";
import { formatCurrency } from "@/freight/lib/format";
import { cn } from "@/lib/utils";
import { useLocale } from "@/hooks/useLocale";
import type { Project } from "@/freight/lib/dataverse/entities";
import { BudgetSalesSheet } from "./BudgetSalesSheet";
import { useBudgetSales, type Tone } from "./budgetSales/useBudgetSales";

interface Props {
  project: Project;
}


export function BudgetSalesCard({ project }: Props) {
  const { t } = useLocale();
  const {
    tahminiKZ,
    gerceklesenKZ,
    tahminiMargin,
    gerceklesenMargin,
    realizedFetching,
    empty,
    Icon,
    iconTone,
  } = useBudgetSales(project);
  const [detailOpen, setDetailOpen] = React.useState(false);
  if (empty) return null;

  return (
    <>
    <GlassPanel
      tone="default"
      role="button"
      tabIndex={0}
      title={t("proj.budget.cardTrigger")}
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
        {
}
        <div className="flex items-center gap-2.5 mb-3">
          <AccentIconBadge size="sm" tone={iconTone}>
            <Icon className="size-4" strokeWidth={2} />
          </AccentIconBadge>
          <div className="min-w-0 flex-1">
            <div className="text-[0.625rem] uppercase tracking-wider text-muted-foreground">
              {t("proj.budget.eyebrow")}
            </div>
            <div className="text-[0.8125rem] font-semibold leading-snug text-foreground/85">
              {t("proj.budget.title")}
            </div>
          </div>
          <ChevronRight className="size-4 shrink-0 text-muted-foreground/50 transition-colors group-hover:text-muted-foreground" />
        </div>

        {
}
        <div className="rounded-xl border border-border/40 overflow-hidden">

          {
}
          <KZFooterRow
            label={t("proj.budget.estimatedPL")}
            marginLabel={t("proj.budget.estimatedMargin")}
            value={tahminiKZ}
            marginPct={tahminiMargin}
            muted
          />
          <KZFooterRow
            label={t("proj.budget.realizedPL")}
            marginLabel={t("proj.budget.realizedMargin")}
            value={gerceklesenKZ}
            marginPct={gerceklesenMargin}
            loading={realizedFetching}
          />
          {
}
          <div
            className={cn(
              "transition-[filter,opacity] duration-200",
              realizedFetching && "blur-[1.5px] opacity-60 pointer-events-none"
            )}
            aria-busy={realizedFetching || undefined}
          >
            <VarianceFooter tahmini={tahminiKZ} gerceklesen={gerceklesenKZ} />
          </div>
        </div>
      </div>
    </GlassPanel>

    <BudgetSalesSheet project={project} open={detailOpen} onOpenChange={setDetailOpen} />
    </>
  );
}

function VarianceFooter({
  tahmini,
  gerceklesen,
}: {
  tahmini: number;
  gerceklesen: number;
}) {
  const { t } = useLocale();
  const delta = gerceklesen - tahmini;
  const deltaPct = tahmini !== 0 ? (delta / Math.abs(tahmini)) * 100 : null;
  const tone: Tone =
    deltaPct == null
      ? "neutral"
      : deltaPct > 5
        ? "positive"
        : deltaPct < -5
          ? "negative"
          : "neutral";
  const valueColor =
    tone === "positive"
      ? "text-pl-pos"
      : tone === "negative"
        ? "text-pl-neg"
        : "text-foreground";
  const achievedPct =
    tahmini > 0 ? (gerceklesen / tahmini) * 100 : null;

  return (
    <>
      <div className="grid grid-cols-[minmax(0,1fr)_auto] gap-x-3 px-3 py-2.5 bg-foreground/[0.06] items-baseline border-t border-border/40">
        <div className="min-w-0">
          <div className="text-[0.65625rem] uppercase tracking-wider font-semibold text-muted-foreground">
            {t("proj.budget.deltaVariance")}
          </div>
          {deltaPct != null && (
            <div className="text-[0.65625rem] text-muted-foreground/80 mt-0.5">
              {deltaPct >= 0
                ? t("proj.budget.aboveEstimate")
                : t("proj.budget.belowEstimate")}
            </div>
          )}
        </div>
        <div className="text-right">
          <div
            className={cn(
              "tabular-nums font-bold text-[0.8125rem]",
              valueColor
            )}
          >
            {delta >= 0 ? "+" : "−"}
            {formatCurrency(Math.abs(delta), "USD")}
          </div>
          {deltaPct != null && (
            <div
              className={cn(
                "text-[0.6875rem] tabular-nums font-semibold mt-0.5",
                valueColor
              )}
            >
              {deltaPct >= 0 ? "+" : ""}
              {deltaPct.toFixed(1)}%
            </div>
          )}
        </div>
      </div>
      {achievedPct != null && (
        <div className="px-3 pt-3 pb-3 border-t border-border/40 bg-foreground/[0.04]">
          <ProgressBar pct={achievedPct} tone={tone} />
        </div>
      )}
    </>
  );
}

const TONE_BAR: Record<Tone, string> = {
  positive:
    "linear-gradient(90deg, var(--pl-pos) 0%, color-mix(in oklab, var(--pl-pos) 74%, var(--background)) 100%)",
  neutral:
    "linear-gradient(90deg, var(--pl-neutral) 0%, color-mix(in oklab, var(--pl-neutral) 74%, var(--background)) 100%)",
  negative:
    "linear-gradient(90deg, var(--pl-neg) 0%, color-mix(in oklab, var(--pl-neg) 74%, var(--background)) 100%)",
};

const TONE_CHIP: Record<Tone, { color: string; bg: string }> = {
  positive: {
    color: "var(--pl-pos)",
    bg: "color-mix(in oklab, var(--pl-pos) 15%, transparent)",
  },
  neutral: {
    color: "var(--pl-neutral)",
    bg: "color-mix(in oklab, var(--pl-neutral) 15%, transparent)",
  },
  negative: {
    color: "var(--pl-neg)",
    bg: "color-mix(in oklab, var(--pl-neg) 15%, transparent)",
  },
};

function ProgressBar({ pct, tone }: { pct: number; tone: Tone }) {
  const { t } = useLocale();
  const clamped = Math.max(0, Math.min(150, pct));
  const fill = (clamped / 150) * 100;
  return (
    <div className="flex items-center gap-2">
      <div
        className="relative flex-1 h-2.5 rounded-full bg-foreground/[0.08] ring-1 ring-foreground/10 overflow-hidden"
        style={{
          boxShadow:
            "inset 0 1px 2px 0 color-mix(in oklab, var(--foreground) 8%, transparent)",
        }}
        role="progressbar"
        aria-label={t("proj.budget.deltaVariance")}
        aria-valuemin={0}
        aria-valuemax={150}
        aria-valuenow={Math.min(150, Math.round(pct))}
        aria-valuetext={`${Math.round(pct)}%`}
      >
        <div
          className="absolute inset-y-0 left-0 rounded-full transition-all duration-500"
          style={{
            width: `${fill}%`,
            backgroundImage: TONE_BAR[tone],
            boxShadow:
              "inset 0 1px 0 0 color-mix(in oklab, var(--background) 35%, transparent)",
          }}
        />
        { }
        <span
          aria-hidden
          className="absolute top-0 bottom-0 w-px bg-foreground/35"
          style={{ left: `${(100 / 150) * 100}%` }}
        />
      </div>
      <span
        className="shrink-0 text-[0.6875rem] font-semibold tabular-nums px-1.5 py-0.5 rounded-sm"
        style={{
          color: TONE_CHIP[tone].color,
          backgroundColor: TONE_CHIP[tone].bg,
        }}
      >
        %{pct.toFixed(1)}
      </span>
    </div>
  );
}

const VALUE_TEXT_CLASS: Record<Tone, string> = {
  positive: "text-pl-pos",
  negative: "text-pl-neg",
  neutral: "text-pl-neutral",
};

const MARGIN_PILL_STYLE: Record<Tone, { color: string; bg: string }> = {
  positive: {
    color: "var(--pl-pos)",
    bg: "color-mix(in oklab, var(--pl-pos) 12%, transparent)",
  },
  negative: {
    color: "var(--pl-neg)",
    bg: "color-mix(in oklab, var(--pl-neg) 12%, transparent)",
  },
  neutral: {
    color: "var(--pl-neutral)",
    bg: "color-mix(in oklab, var(--pl-neutral) 12%, transparent)",
  },
};


function KZFooterRow({
  label,
  marginLabel,
  value,
  marginPct,
  muted = false,
  loading = false,
}: {
  label: string;
  marginLabel: string;
  value: number;
  marginPct: number | null;
  muted?: boolean;
  loading?: boolean;
}) {
  const marginTone: Tone = muted
    ? "neutral"
    : marginPct == null || (marginPct >= -5 && marginPct <= 5)
      ? "neutral"
      : marginPct > 5
        ? "positive"
        : "negative";
  const valueTone: Tone = muted
    ? "neutral"
    : value > 0
      ? "positive"
      : value < 0
        ? "negative"
        : "neutral";
  const marginPill = MARGIN_PILL_STYLE[marginTone];
  return (
    <div
      className="grid grid-cols-[minmax(0,1fr)_auto] gap-x-3 px-3 py-2.5 text-[0.71875rem] bg-foreground/[0.04] items-baseline border-t border-border/40"
      aria-busy={loading || undefined}
    >
      <div className="min-w-0">
        <div className="font-semibold uppercase tracking-wider text-[0.65625rem] text-muted-foreground">
          {label}
        </div>
        {loading ? (
          <span
            className="inline-block mt-1 h-[1.125rem] w-32 rounded-md bg-foreground/[0.08] overflow-hidden relative"
            aria-hidden
          >
            <span className="absolute inset-0 bg-gradient-to-r from-transparent via-foreground/10 to-transparent bg-row-shimmer" />
          </span>
        ) : (
          marginPct != null && (
            <span
              className="inline-flex items-center mt-1 px-2 py-[0.1875rem] rounded-md text-[0.71875rem] font-semibold tabular-nums tracking-tight"
              style={{ color: marginPill.color, backgroundColor: marginPill.bg }}
            >
              {marginLabel} %{marginPct.toFixed(1)}
            </span>
          )
        )}
      </div>
      {loading ? (
        <div
          className="h-[1.25rem] w-28 rounded-md bg-foreground/[0.08] overflow-hidden relative justify-self-end"
          aria-hidden
        >
          <span className="absolute inset-0 bg-gradient-to-r from-transparent via-foreground/10 to-transparent bg-row-shimmer" />
        </div>
      ) : (
        <div
          className={cn(
            "text-right tabular-nums text-[0.8125rem] font-bold",
            VALUE_TEXT_CLASS[valueTone]
          )}
        >
          {value >= 0 ? "+" : "−"}
          {formatCurrency(Math.abs(value), "USD")}
        </div>
      )}
    </div>
  );
}
