import { useVesselSource, type VesselSourceMode } from "@/freight/data/vesselSource";
import { formatDate } from "@/freight/lib/format";
import { useLocale } from "@/hooks/useLocale";
import { cn } from "@/lib/utils";

const MODES: VesselSourceMode[] = ["erp", "fabric"];

/**
 * Sefer Takibi başlığında gemi planı kaynağı: ERP ↔ Power BI. Yalnız tam yöneticide çizilir
 * (`vesselSource.ts`). Durum (okunuyor · okunamadı · veri tarihi) düğmenin yanında YAZILIR —
 * dokunmatikte balon açılmıyor ve hangi kaynağa bakıldığı kararın kendisi.
 * `evo`: yeni tasarımın başlığı (görünüm seçicinin dili), `classic`: eski ekranın liste başlığı.
 */
export function VesselSourceToggle({ variant }: { variant: "evo" | "classic" }) {
  const { t } = useLocale();
  const src = useVesselSource();
  if (!src.available) return null;

  const note =
    src.mode !== "fabric"
      ? null
      : src.status === "loading"
        ? t("vessels.source.loading")
        : src.status === "error"
          ? t("vessels.source.error")
          : src.etlDate
            ? t("vessels.source.asOf").replace("{date}", formatDate(src.etlDate))
            : null;

  const buttons = MODES.map((m) => (
    <button
      key={m}
      type="button"
      aria-pressed={src.mode === m}
      onClick={() => src.setMode(m)}
      className={
        variant === "classic"
          ? cn(
              "h-8 px-2.5 text-[0.75rem] font-medium transition-colors [@media(pointer:coarse)]:min-h-9",
              src.mode === m ? "bg-foreground/[0.08] text-foreground" : "text-muted-foreground hover:text-foreground",
            )
          : undefined
      }
    >
      {t(`vessels.source.${m}`)}
    </button>
  ));

  const status = note && (
    <span
      role={src.status === "error" ? "alert" : "status"}
      className={
        variant === "classic"
          ? cn("text-[0.6875rem] leading-tight", src.status === "error" ? "text-pl-neg" : "text-muted-foreground")
          : "evo-src-note"
      }
      data-error={src.status === "error" ? "" : undefined}
    >
      {note}
      {src.status === "error" && (
        <button
          type="button"
          onClick={src.retry}
          className={variant === "classic" ? "ml-1.5 font-medium text-foreground underline underline-offset-2" : "evo-src-retry"}
        >
          {t("errors.retry")}
        </button>
      )}
    </span>
  );

  if (variant === "evo") {
    return (
      <div className="evo-src">
        <div className="evo-seg" role="group" aria-label={t("vessels.source.aria")} title={t("vessels.source.hint")}>
          {buttons}
        </div>
        {status}
      </div>
    );
  }
  return (
    <div className="flex shrink-0 flex-col items-end gap-0.5">
      <div
        role="group"
        aria-label={t("vessels.source.aria")}
        title={t("vessels.source.hint")}
        className="inline-flex overflow-hidden rounded-md border border-border"
      >
        {buttons}
      </div>
      {status}
    </div>
  );
}
