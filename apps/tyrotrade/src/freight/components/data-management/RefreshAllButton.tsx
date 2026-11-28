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
  /** Async functions to invoke sequentially. Each one returns when its fetch
   *  + cache write are complete. */
  steps: Array<{ label: string; refetch: () => Promise<void> }>;
  className?: string;
}

/**
 * Premium gradient refresh button — visually mirrors `AskAiButton` so the two
 * primary call-to-actions feel like a coherent pair (one pulls fresh data,
 * the other talks to the AI). Brand palette accent gradient, animated
 * shimmer on hover, icon spins while busy.
 *
 * Idle label: "Güncelle". While running: "<currentEntity>… X/N".
 */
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

    // Same toast the post-login auto-refresh fires — one surface for every
    // refresh in the app, so a manual and an automatic sync look identical.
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
          // Çubuk biten adımlarda durur: son adım başlarken %100 görünmesin.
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
      // Pull project count from the just-written cache so the success
      // toast can show "437 proje senkronlandı". Falls back gracefully
      // when the cache slot is unexpectedly missing.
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
      // `disabled` değil: düğme odağı kaybedip sayfa gövdesine düşürüyordu; tıklama işleyicide engelleniyor.
      aria-disabled={busy}
      data-testid="refresh-all-button"
      // Dönüş yalnız fareyle: dokunmatikte enter olayı tetiklenip takılı kalır.
      onPointerEnter={(e) => e.pointerType === "mouse" && setHovered(true)}
      onPointerLeave={() => setHovered(false)}
      // Sessiz hap ailesi (Sabit Giderler ile aynı): gradyan dolgu, beyaz
      // metin ve hover büyümesi söküldü. Renk yalnızca İKONUN çizgisinde —
      // yenile bir eylem düğmesidir, marka afişi değil.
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
      {/* Boştayken etiket dar ekranda düşer, ikon kalır — araç çubuğu
          telefonda tek satıra sığsın diye. ÇALIŞIRKEN metin her zaman
          görünür: "Satış Toplamları… 7/12" ilerlemenin tek göstergesi ve
          onu gizlemek "takıldı mı?" sorusunu cevapsız bırakırdı. Gizliyken de
          ekran okuyucu adı okur (`sr-only`). */}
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
