import * as React from "react";
import { toast } from "sonner";
import { Loader2 } from "@/freight/icons";
import { HugeiconsIcon } from "@hugeicons/react";
import Download01Icon from "@hugeicons/core-free-icons/Download01Icon";
import { cn } from "@/lib/utils";
import {
  exportSheetsToExcel,
  type ExcelSheetSpec,
} from "@/freight/lib/export/excelExport";
import { useLocale } from "@/hooks/useLocale";

/** Excel'in marka yeşili — tema accent'inden bilinçli olarak bağımsız:
 *  buton "bu bir Excel indirmesi" diye okunmalı (TONE_* sabitleri gibi
 *  semantik, tema-bağımsız bir ton).
 *  Bu yüzden --brand-* değil --success: palet değişse de "başarı/indirme"
 *  anlamı korunur, dark mode'da ise token kendi karşılığına döner. */
const EXCEL_GRADIENT =
  "linear-gradient(135deg, color-mix(in oklab, var(--success) 72%, white) 0%, var(--success) 55%, color-mix(in oklab, var(--success) 62%, black) 100%)";
const EXCEL_RING = "color-mix(in oklab, var(--success) 50%, transparent)";

/**
 * "Excel" — Veri Yönetimi araç çubuğunda Güncelle'nin yanındaki indirme
 * butonu. Tıklanınca `sheets()` ile o anki master-cache satırları
 * toplanır ve çok sayfalı bir .xlsx olarak indirilir (Güncelle ile dolan
 * sekmeler; ilk sayfa Projeler — sıra çağıranın verdiği dizidir).
 *
 * `sheets` bir FONKSİYON: satırlar tıklama ANINDA okunur, böylece buton
 * mount edildikten sonra gelen bir Güncelle'nin taze verisi indirilir.
 * SheetJS lazy yüklenir (~400 KB) — basmayan kullanıcı bedelini ödemez.
 */
export function ExcelExportButton({
  sheets,
  fileNameBase = "tyrotrade-veri-yonetimi",
  className,
  variant = "brand",
}: {
  sheets: () => ExcelSheetSpec[];
  fileNameBase?: string;
  className?: string;
  /**
   * "brand" — Veri Yönetimi'ndeki yeşil gradyanlı hap (mevcut görünüm).
   * "quiet" — Sabit Giderler'in sessiz hap ailesi: gradyan yok, Excel
   * kimliğini yalnızca İKONUN yeşili taşır (küçük renkli işaret kimliği
   * taşır, düğmenin kendisi değil).
   */
  variant?: "brand" | "quiet";
}) {
  const { t } = useLocale();
  const [busy, setBusy] = React.useState(false);

  const handleClick = React.useCallback(async () => {
    if (busy) return;
    setBusy(true);
    try {
      const specs = sheets();
      const written = await exportSheetsToExcel(specs, fileNameBase);
      if (written === 0) {
        toast.error(t("dm.excel.empty.toast"));
      } else {
        toast.success(
          t("dm.excel.success.toast").replace("{count}", String(written))
        );
      }
    } catch (err) {
      // eslint-disable-next-line no-console
      console.warn("[ExcelExportButton] export failed:", err);
      toast.error(t("dm.excel.fail.toast"));
    } finally {
      setBusy(false);
    }
  }, [busy, sheets, fileNameBase, t]);

  if (variant === "quiet") {
    return (
      <button
        type="button"
        onClick={handleClick}
        disabled={busy}
        title={t("dm.excel.title")}
        className={cn(
          "inline-flex h-9 shrink-0 items-center gap-2 self-center justify-center rounded-full border border-foreground/[0.12] px-3.5",
          "whitespace-nowrap text-[0.8125rem] font-medium text-foreground transition-colors",
          "hover:bg-foreground/[0.05] active:scale-[0.98]",
          "disabled:cursor-wait disabled:opacity-60",
          "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40",
          className
        )}
      >
        {busy ? (
          <Loader2 className="size-4 animate-spin" strokeWidth={2.25} />
        ) : (
          <HugeiconsIcon
            icon={Download01Icon}
            size={15}
            strokeWidth={2}
            className="text-[var(--success)]"
          />
        )}
        {/* Etiket dar ekranda düşer, ikon kalır: bu düğme araç çubuğunda
            beş kontrolden biri ve telefonda etiketleri toplamı satırı iki
            kata çıkarıyordu. İşlev yerinde, yalnızca adı gizli — `title`
            ve `aria-label` onu taşımaya devam ediyor. */}
        <span className="hidden sm:inline">
          {busy ? t("dm.excel.preparing") : t("dm.excel.label")}
        </span>
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={handleClick}
      disabled={busy}
      title={t("dm.excel.title")}
      className={cn(
        "group relative inline-flex items-center gap-2 shrink-0 self-center",
        "rounded-full px-3.5 h-9 text-[0.8125rem] font-semibold text-[var(--success-foreground)]",
        "ring-1 ring-white/15 hover:ring-white/30",
        "transition-[color,background-color,border-color,box-shadow,opacity,transform,scale,translate] duration-200",
        "disabled:opacity-85 disabled:cursor-wait",
        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-offset-background",
        "overflow-hidden whitespace-nowrap justify-center",
        className
      )}
      style={{
        background: EXCEL_GRADIENT,
        boxShadow: `0 4px 12px -4px ${EXCEL_RING}, inset 0 1px 0 0 rgba(255,255,255,0.2)`,
      }}
    >
            {busy ? (
        <Loader2 className="size-4 animate-spin" strokeWidth={2.25} />
      ) : (
        <HugeiconsIcon icon={Download01Icon} size={16} strokeWidth={2} />
      )}
      {busy ? t("dm.excel.preparing") : t("dm.excel.label")}
    </button>
  );
}
