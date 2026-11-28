import { toast } from "sonner"
import { HugeiconsIcon } from "@hugeicons/react"
import Download04Icon from "@hugeicons/core-free-icons/Download04Icon"
import { Button } from "@/components/ui/button"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { cbotFilename, exportChartPng, exportTablePng } from "@/cbot/lib/pngExport"
import { useLocale } from "@/hooks/useLocale"

/**
 * Logolu PNG indirme: çerçevesiz indirme simgesi (kart başlığında sessiz durur); adı `aria-label` ve
 * ipucunda.
 *
 * Grafik/harita: `containerRef` içindeki `svg[data-png]` (yoksa Recharts yüzeyi) çizilir.
 * Tablo: `table = { columns: [{ label, align? }], rows: string[][] }` kanvasa elle çizilir.
 * `legend`: [{ label, cssVar? , color? }] — grafiğin altına anahtar olarak eklenir.
 */
export function ExportPngButton({ kind = "chart", containerRef, table, legend, title, subtitle, source, name }) {
  const { t } = useLocale()

  async function run() {
    try {
      const filename = cbotFilename(name ?? title)
      if (kind === "table") {
        exportTablePng({ ...table, filename, title, subtitle, source })
        return
      }
      const root = containerRef?.current
      const svg = root?.querySelector("svg[data-png]") ?? root?.querySelector("svg.recharts-surface")
      if (!svg) throw new Error("no-svg")
      await exportChartPng(svg, { filename, title, subtitle, source, legend })
    } catch {
      toast.error(t("cbot.png.failed"))
    }
  }

  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <Button type="button" variant="ghost" size="icon" onClick={run} aria-label={t("cbot.png")} className="cbot-png-btn">
          <HugeiconsIcon icon={Download04Icon} strokeWidth={1.75} />
        </Button>
      </TooltipTrigger>
      <TooltipContent>{t("cbot.png")}</TooltipContent>
    </Tooltip>
  )
}
