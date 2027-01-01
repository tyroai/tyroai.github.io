import * as React from "react";
import { startRefreshToast } from "@/lib/refreshToast";
import { HugeiconsIcon } from "@hugeicons/react";
import RefreshIcon from "@hugeicons/core-free-icons/RefreshIcon";
import { RichTooltip } from "@/freight/components/common/RichTooltip";
import { cn } from "@/lib/utils";
import { useBrandAccent } from "@/freight/hooks/useBrandAccent";
import { readCache } from "@/freight/lib/storage/entityCache";
import { MAIN_TRADER_ID } from "@/freight/lib/dataverse/refreshAll";
import { useLocale } from "@/hooks/useLocale";
import { refreshStepLabel } from "@/freight/lib/dataverse/refreshStepLabels";
import { refreshErrorToastProps } from "@/freight/lib/dataverseErrorExplain";

interface RefreshAllButtonProps {
  steps: Array<{ label: string; refetch: () => Promise<void> }>;
  className?: string;
}

export function RefreshAllButton({
  steps,
  className,
}: RefreshAllButtonProps) {
  const { t } = useLocale();
  const accent = useBrandAccent();
  const [hovered, setHovered] = React.useState(false);
  const [busy, setBusy] = React.useState(false);
  const [currentLabel, setCurrentLabel] = React.useState("");
  const [progress, setProgress] = React.useState({ done: 0, total: 0 });

  async function refreshAll() {
    if (busy) return;
    const refreshingLabel = t("freight.autoRefresh.loading");
    const doneLabel = t("freight.autoRefresh.done");
    const doneDetail = t("freight.autoRefresh.doneDetail");
    const failedLabel = t("freight.autoRefresh.failed");
    setBusy(true);
    setProgress({ done: 0, total: steps.length });
    const startedAt = Date.now();

    const refreshToast = startRefreshToast({ title: refreshingLabel });

    let failedStep: string | null = null;
    let failureMessage: string | null = null;
    try {
      for (let i = 0; i < steps.length; i++) {
        const step = steps[i];
        setCurrentLabel(refreshStepLabel(step.label, t));
        refreshToast.progress({
          label: refreshStepLabel(step.label, t),
          step: i + 1,
          totalSteps: steps.length,
          fraction: i / steps.length,
        });
        try {
          await step.refetch();
        } catch (err) {
          failedStep = step.label;
          failureMessage = err instanceof Error ? err.message : String(err);
          break;
        }
        setProgress({ done: i + 1, total: steps.length });
      }
    } finally {
      setBusy(false);
      setCurrentLabel("");
    }

    const durationSec = (Date.now() - startedAt) / 1000;

    if (failedStep) {
      refreshToast.error(
        refreshErrorToastProps(failedLabel.replace("{label}", refreshStepLabel(failedStep, t)), failureMessage, t),
      );
    } else {
      const cached = readCache(
        "mserp_etgtryprojecttableentities"
      );
      const projectCount = cached?.totalCount ?? cached?.value.length;
      refreshToast.success({
        title: doneLabel,
        detail: doneDetail
          .replace("{count}", String(projectCount ?? 0))
          .replace("{seconds}", durationSec.toFixed(1)),
      });
    }
  }

  const label = busy
    ? `${currentLabel}… ${progress.done}/${progress.total}`
    : t("dm.refresh.label");


  const button = (
    <button
      type="button"
      onClick={refreshAll}
      aria-disabled={busy}
      data-testid="refresh-all-button"
      onPointerEnter={(e) => e.pointerType === "mouse" && setHovered(true)}
      onPointerLeave={() => setHovered(false)}
      className={cn(
        "group relative inline-flex h-9 shrink-0 items-center justify-center gap-2 self-center",
        "rounded-full border border-foreground/[0.12] px-3.5",
        "text-[0.8125rem] font-medium text-foreground transition-colors",
        "hover:bg-foreground/[0.05] active:scale-[0.98]",
        "disabled:cursor-wait disabled:opacity-60",
        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40",
        "whitespace-nowrap",
        className
      )}
    >
      <HugeiconsIcon
        icon={RefreshIcon}
        size={16}
        strokeWidth={1.9}
        style={{ color: accent.solid, transitionTimingFunction: "cubic-bezier(0.23, 1, 0.32, 1)" }}
        className={cn(
          "relative z-[1] shrink-0 transition-transform duration-200",
          busy ? "animate-spin" : hovered ? "rotate-[120deg]" : "rotate-0"
        )}
      />
      {
}
      <span className={busy ? "relative z-[1]" : "sr-only sm:not-sr-only sm:relative sm:z-[1]"}>{label}</span>
    </button>
  );

  return (
    <RichTooltip
      icon={RefreshIcon}
      title={t("dm.refresh.tip.title")}
      lead={t("dm.refresh.tip.what")}
      rows={[
        { label: t("dm.refresh.tip.scopeLabel"), value: t("dm.refresh.tip.scope").replace("{trader}", MAIN_TRADER_ID) },
        { label: t("dm.refresh.tip.stepsLabel"), value: t("dm.refresh.tip.steps") },
      ]}
      note={t("dm.refresh.tip.duration")}
    >
      {button}
    </RichTooltip>
  );
}
