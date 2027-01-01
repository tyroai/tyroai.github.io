import * as React from "react";
import NumberFlow from "@number-flow/react";
import { AnimatePresence, motion, useReducedMotion, useSpring, useTransform } from "motion/react";
import { HugeiconsIcon } from "@hugeicons/react";
import Alert02Icon from "@hugeicons/core-free-icons/Alert02Icon";
import { GlassPanel } from "@/freight/components/glass/GlassPanel";
import { ArcSpinner } from "@/components/common/ArcSpinner";
import {
  dataverseErrorKind,
  missingPrivilege,
  missingPrivilegeTable,
} from "@/freight/lib/dataverseErrorKind";
import { explainDataverseError, explainText } from "@/freight/lib/dataverseErrorExplain";
import { useBrandAccent } from "@/freight/hooks/useBrandAccent";
import { REPORT_COMPANIES, type FetchProgress } from "@/freight/lib/dataverse/fixedCosts";
import { EXPENSE_CATEGORIES } from "@/freight/data/expenseAccounts";
import { getNumberLocale } from "@/lib/numberLocale";
import { FREIGHT_DATAVERSE_URL } from "@/lib/msal";
import { useAccess } from "@/hooks/useAccess";
import { useLocale } from "@/hooks/useLocale";
import { cn } from "@/lib/utils";


const ThinkingOrb = React.lazy(() =>
  import("thinking-orbs").then((m) => ({ default: m.ThinkingOrb })),
);

const STAGE_PILL = cn(
  "flex w-[min(460px,calc(100vw-3rem))] items-center gap-4 overflow-hidden",
  "rounded-[2rem] py-3 pl-3 pr-5",
  "bg-[oklch(0.19_0.02_250/0.92)] backdrop-blur-2xl backdrop-saturate-150",
  "ring-1 ring-white/10",
  "shadow-[0_1px_0_0_rgb(255_255_255/0.10)_inset,0_24px_56px_-16px_rgb(0_0_0/0.55),0_8px_20px_-8px_rgb(0_0_0/0.4)]",
);

export const STAGE_EXIT_HOLD_MS = 250;
export const STAGE_MIN_VISIBLE_MS = 600;

export function LoadingStage({
  progress,
  from,
  to,
  error,
  onRetry,
}: {
  progress: FetchProgress;
  from: string;
  to: string;
  error: string | null;
  onRetry: () => void;
}) {
  const { t, locale } = useLocale();
  const accent = useBrandAccent();
  const reduceMotion = useReducedMotion();
  const access = useAccess();
  const [copiedFor, setCopiedFor] = React.useState<string | null>(null);
  const copied = copiedFor !== null && copiedFor === error;

  const adminReport = React.useMemo(() => {
    const priv = missingPrivilege(error);
    const table = missingPrivilegeTable(error);
    return [
      `tyro Trade · ${t("nav.fixedCosts")}`,
      `${t("fc.err.rep.user")}: ${access.identity ?? access.label ?? "—"}`,
      `${t("fc.err.rep.env")}: ${FREIGHT_DATAVERSE_URL}`,
      table ? `${t("fc.err.rep.table")}: ${table}` : null,
      priv ? `${t("fc.err.rep.priv")}: ${priv} (Read)` : null,
      explainDataverseError(error).entity ? `F&O entity: ${explainDataverseError(error).entity}` : null,
      `${t("fc.err.rep.when")}: ${new Date().toISOString()}`,
      "",
      `${t("fc.err.rep.raw")}:`,
      error ?? "",
    ]
      .filter((x) => x !== null)
      .join("\n");
  }, [error, access, t]);

  const spring = useSpring(0, { stiffness: 70, damping: 22 });
  const prevRatioRef = React.useRef(0);
  React.useEffect(() => {
    const regressed = progress.ratio < prevRatioRef.current;
    prevRatioRef.current = progress.ratio;
    if (reduceMotion || regressed) spring.jump(progress.ratio);
    else spring.set(progress.ratio);
  }, [progress.ratio, reduceMotion, spring]);
  const barWidth = useTransform(spring, (v) => `${Math.min(1, Math.max(0, v)) * 100}%`);

  const pct = Math.round(Math.min(1, Math.max(0, progress.ratio)) * 100);
  const indeterminate = progress.ratio <= 0 && progress.slicesDone === 0;

  const dateFmt = React.useMemo(
    () => new Intl.DateTimeFormat(getNumberLocale(), { day: "2-digit", month: "2-digit", year: "numeric" }),
    [locale],
  );
  const periodCaption = t("fc.load.period")
    .replace("{from}", dateFmt.format(new Date(`${from}T00:00:00`)))
    .replace("{to}", dateFmt.format(new Date(`${to}T00:00:00`)))
    .replace("{slices}", String(Math.max(1, progress.sliceCount)));

  const phase = progress.phase;
  const phaseLabel =
    phase === "scan"
      ? t("fc.load.scan")
      : phase === "parties"
        ? t("fc.load.parties")
        : t("fc.load.finalize");

  const scopeFacts = React.useMemo(
    () => [
      t("fc.load.scope.companies").replace("{n}", String(REPORT_COMPANIES.length)),
      t("fc.load.scope.categories").replace("{n}", String(EXPENSE_CATEGORIES.length)),
      t("fc.load.scope.months").replace("{n}", String(Math.max(1, progress.sliceCount))),
    ],
    [t, progress.sliceCount],
  );
  const [scopeIndex, setScopeIndex] = React.useState(0);
  React.useEffect(() => {
    if (!indeterminate) return;
    const id = setInterval(() => setScopeIndex((i) => (i + 1) % scopeFacts.length), 1600);
    return () => clearInterval(id);
  }, [indeterminate, scopeFacts.length]);

  return (
    <GlassPanel tone="default" className="glass-2xl flex min-h-0 flex-1 flex-col">
      <div className="grid min-h-[min(52vh,480px)] flex-1 place-items-center px-6 py-10">
        {error ? (
          <div className="flex max-w-[32.5rem] flex-col items-center text-center">
            <div className="grid size-12 place-items-center rounded-full bg-destructive/10 text-destructive">
              <HugeiconsIcon icon={Alert02Icon} size={22} strokeWidth={2} />
            </div>
            {
}
            {dataverseErrorKind(error) === "permission" ? (
              <>
                <p className="mt-4 text-[0.84375rem] font-semibold text-foreground">
                  {t("fc.error.permission")}
                </p>
                <p className="mt-1.5 text-[0.78125rem] leading-relaxed text-muted-foreground">
                  {explainDataverseError(error).kind.startsWith("fo-")
                    ?
                      Object.values(explainText(explainDataverseError(error), t)).filter(Boolean).join(" ")
                    : missingPrivilege(error)
                    ? t("fc.error.permission.lead")
                        .replace("{priv}", missingPrivilege(error) ?? "")
                        .replace("{table}", missingPrivilegeTable(error) ?? "")
                    : t("fc.error.permission.leadPlain")}
                </p>
                {
}
                <details className="mt-3 w-full text-left">
                  <summary className="cursor-pointer list-none text-[0.71875rem] font-medium text-muted-foreground/80 hover:text-foreground">
                    {t("fc.error.details")}
                  </summary>
                  <pre className="mt-2 max-h-56 select-text overflow-auto whitespace-pre-wrap break-words rounded-lg bg-[var(--plane-1)] p-2.5 text-[0.6875rem] leading-relaxed text-muted-foreground ring-1 ring-[var(--plane-line-soft)]">
                    {adminReport}
                  </pre>
                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard?.writeText(adminReport).then(
                        () => setCopiedFor(error),
                        () => setCopiedFor(null),
                      );
                    }}
                    className="mt-2 h-8 rounded-full border border-foreground/[0.12] px-3.5 text-[0.75rem] font-medium text-foreground transition-colors hover:bg-foreground/[0.05]"
                  >
                    {copied ? t("fc.error.copied") : t("fc.error.copy")}
                  </button>
                </details>
              </>
            ) : (
              <>
                <p className="mt-4 text-[0.8125rem] font-medium text-foreground">{t("fc.error")}</p>
                <p className="mt-1 break-words text-[0.75rem] leading-relaxed text-muted-foreground">
                  {error}
                </p>
              </>
            )}
            <button
              type="button"
              onClick={onRetry}
              className="mt-4 h-8 rounded-full border border-foreground/[0.12] px-3.5 text-[0.75rem] font-medium text-foreground transition-colors hover:bg-foreground/[0.05]"
            >
              {t("fc.retry")}
            </button>
          </div>
        ) : (
          <div className="flex max-w-full flex-col items-center text-center">
            {
}
            <div className={STAGE_PILL}>
              <span
                role="progressbar"
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={indeterminate ? undefined : pct}
                aria-label={t("fc.load.aria")}
                className="grid size-16 shrink-0 place-items-center text-white/60"
              >
                {
}
                <React.Suspense fallback={<ArcSpinner className="size-10" />}>
                  <ThinkingOrb state="searching" size={64} theme="dark" aria-hidden="true" />
                </React.Suspense>
              </span>

              <div className="min-w-0 flex-1 text-left">
                { }
                <div aria-live="polite" className="flex min-w-0 items-baseline gap-2.5">
                  <AnimatePresence mode="wait" initial={false}>
                    {indeterminate ? (
                      <motion.span
                        key="phase-lead"
                        initial={reduceMotion ? { opacity: 0 } : { opacity: 0, y: 4 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={reduceMotion ? { opacity: 0 } : { opacity: 0, y: -4 }}
                        transition={{ duration: 0.18 }}
                        className="min-w-0 truncate text-[0.9375rem] font-semibold tracking-tight text-white"
                      >
                        {phaseLabel}
                      </motion.span>
                    ) : (
                      <motion.span
                        key="pct"
                        initial={reduceMotion ? { opacity: 0 } : { opacity: 0, y: 4 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.18 }}
                        className="shrink-0 text-[1.625rem] font-semibold leading-none tracking-tight tabular-nums text-white"
                      >
                        <NumberFlow
                          value={pct / 100}
                          locales={getNumberLocale()}
                          format={{ style: "percent", maximumFractionDigits: 0 }}
                        />
                      </motion.span>
                    )}
                  </AnimatePresence>
                  {!indeterminate && (
                    <span className="min-w-0 truncate text-[0.8125rem] font-medium text-white/70">
                      {phaseLabel}
                      {phase === "scan" && progress.sliceCount > 1 && progress.slicesDone > 0 && (
                        <span className="ml-1.5 tabular-nums text-white/45">
                          {t("fc.load.slice")
                            .replace("{done}", String(progress.slicesDone))
                            .replace("{total}", String(progress.sliceCount))}
                        </span>
                      )}
                    </span>
                  )}
                </div>

                {
}
                <div className="mt-1.5 h-[1.125rem] text-[0.78125rem] text-white/55">
                  <AnimatePresence mode="wait" initial={false}>
                    {indeterminate ? (
                      <motion.p
                        key={`scope-${scopeIndex}`}
                        initial={reduceMotion ? { opacity: 0 } : { opacity: 0, y: 4 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={reduceMotion ? { opacity: 0 } : { opacity: 0, y: -4 }}
                        transition={{ duration: 0.22 }}
                        className="truncate leading-[1.125rem] tabular-nums"
                      >
                        {scopeFacts[scopeIndex]}
                      </motion.p>
                    ) : (
                      <motion.p
                        key="tally"
                        initial={reduceMotion ? { opacity: 0 } : { opacity: 0, y: 4 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.22 }}
                        className="truncate leading-[1.125rem] tabular-nums"
                      >
                        <NumberFlow value={progress.scannedVouchers} locales={getNumberLocale()} />
                        {" " + tallyPart(t, 0)}
                        <span className="mx-1 text-white/25">·</span>
                        <NumberFlow value={progress.rows} locales={getNumberLocale()} />
                        {" " + tallyPart(t, 1)}
                      </motion.p>
                    )}
                  </AnimatePresence>
                </div>

                {
}
                {!indeterminate && (
                  <div aria-hidden className="relative mt-2.5 h-[0.25rem] overflow-hidden rounded-full bg-white/10">
                    <motion.div className="h-full rounded-full bg-white/85" style={{ width: barWidth }} />
                  </div>
                )}
              </div>
            </div>

            {
}
            <div className="mt-7 flex items-center justify-center gap-3">
              <Step label={t("fc.load.step.scan")} state={stepState("scan", phase)} accent={accent.solid} pulse={!reduceMotion} />
              <span aria-hidden className="h-px w-10 bg-foreground/[0.12]" />
              <Step label={t("fc.load.step.parties")} state={stepState("parties", phase)} accent={accent.solid} pulse={!reduceMotion} />
              <span aria-hidden className="h-px w-10 bg-foreground/[0.12]" />
              <Step label={t("fc.load.step.finalize")} state={stepState("finalize", phase)} accent={accent.solid} pulse={!reduceMotion} />
            </div>

            {
}
            <p className="mt-4 text-[0.78125rem] tabular-nums text-muted-foreground">{periodCaption}</p>
          </div>
        )}
      </div>
    </GlassPanel>
  );
}

function tallyPart(t: (k: string) => string, index: 0 | 1): string {
  const parts = t("fc.load.tally")
    .split("·")
    .map((s) => s.replace("{vouchers}", "").replace("{rows}", "").trim());
  return parts[index] ?? "";
}

const PHASE_ORDER = ["scan", "parties", "finalize"] as const;

function stepState(
  step: (typeof PHASE_ORDER)[number],
  current: FetchProgress["phase"],
): "done" | "active" | "pending" {
  const s = PHASE_ORDER.indexOf(step);
  const c = PHASE_ORDER.indexOf(current);
  return s < c ? "done" : s === c ? "active" : "pending";
}

function Step({
  label,
  state,
  accent,
  pulse,
}: {
  label: string;
  state: "done" | "active" | "pending";
  accent: string;
  pulse: boolean;
}) {
  return (
    <span className="flex items-center gap-2.5">
      <span
        className={cn(
          "size-2.5 rounded-full",
          state === "done" && "bg-foreground",
          state === "pending" && "bg-foreground/20",
          state === "active" && pulse && "animate-pulse",
        )}
        style={state === "active" ? { background: accent } : undefined}
      />
      <span
        className={cn(
          "text-[0.875rem] leading-none",
          state === "active" ? "font-semibold text-foreground" : "text-muted-foreground",
          state === "pending" && "text-muted-foreground/60",
        )}
      >
        {label}
      </span>
    </span>
  );
}
