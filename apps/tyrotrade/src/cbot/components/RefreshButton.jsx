import { useState } from "react"
import { toast } from "sonner"
import { HugeiconsIcon } from "@hugeicons/react"
import RotateClockwiseIcon from "@hugeicons/core-free-icons/RotateClockwiseIcon"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { loadCbotFile, refreshCbotData, useCbotData } from "@/cbot/data/useCbotData"
import { formatStamp, latestFetch, refreshOutcome } from "@/cbot/lib/refresh"
import { useLocale } from "@/hooks/useLocale"
import { cn } from "@/lib/utils"

/**
 * Başlıktaki "Verileri yenile": sitenin yayınladığı en son veriyi yeniden okur (açık duran sekme gece
 * yayınından habersiz kalır). Kaynaklara (USDA, CFTC) GİTMEZ: onları gece işi tarar. Sonucu toast söyler;
 * yeni alım yoksa "güncel" der ve kaynakların ne zaman tarandığını hatırlatır.
 */
export function RefreshButton() {
  const { t } = useLocale()
  const manifest = useCbotData("manifest")
  const [busy, setBusy] = useState(false)

  async function run() {
    if (busy) return
    setBusy(true)
    try {
      const before = latestFetch(manifest.data)
      const { failed } = await refreshCbotData()
      const after = latestFetch(await loadCbotFile("manifest").catch(() => null))
      const outcome = refreshOutcome({ before, after, failed })
      const stamp = after ? t("cbot.refresh.stamp", { date: formatStamp(after) }) : undefined
      if (outcome === "failed") toast.error(t("cbot.refresh.failed"), { description: t("cbot.refresh.failedNote") })
      else if (outcome === "same") toast(t("cbot.refresh.same"), { description: `${stamp} ${t("cbot.refresh.sameNote")}` })
      else toast.success(t("cbot.refresh.fresh"), { description: stamp })
    } finally {
      setBusy(false)
    }
  }

  const last = latestFetch(manifest.data)
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        {/* Arama kutusuyla aynı yüzey (macOS araç çubuğu düğmesi): kenarlık, hafif zemin, basınca küçülür. Yüklenirken
            soluklaşmaz (disabled yok): ok döner, imleç "bekle" olur. */}
        <button
          type="button"
          onClick={run}
          aria-busy={busy}
          aria-label={t("cbot.refresh.label")}
          className={cn(
            "grid size-9 shrink-0 place-items-center rounded-xl border border-input/80 bg-background/60 text-muted-foreground shadow-xs transition",
            "hover:border-input hover:bg-accent hover:text-foreground active:scale-95",
            "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
            busy && "cursor-progress text-foreground",
          )}
        >
          <HugeiconsIcon
            icon={RotateClockwiseIcon}
            strokeWidth={1.75}
            className={cn("size-[1.125rem]", busy && "animate-spin motion-reduce:animate-none")}
          />
        </button>
      </TooltipTrigger>
      <TooltipContent>
        {/* TooltipContent esnek satırdır: iki satır tek blok altında durur. */}
        <div className="grid gap-0.5">
          <span>{t("cbot.refresh.label")}</span>
          {last ? <span className="opacity-70">{t("cbot.refresh.stamp", { date: formatStamp(last) })}</span> : null}
        </div>
      </TooltipContent>
    </Tooltip>
  )
}
