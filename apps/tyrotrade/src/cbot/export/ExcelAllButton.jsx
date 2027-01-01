import { toast } from "sonner"
import { HugeiconsIcon } from "@hugeicons/react"
import Download04Icon from "@hugeicons/core-free-icons/Download04Icon"
import { Button } from "@/components/ui/button"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { downloadXlsx } from "@/cbot/lib/excelExport"
import { cbotFilename } from "@/cbot/lib/pngExport"
import { useLocale } from "@/hooks/useLocale"

export function ExcelAllButton({ registry, name }) {
  const { t, locale } = useLocale()
  async function run() {
    const sheets = [...registry.values()]
    if (!sheets.length) {
      toast.info(t("cbot.excel.empty"))
      return
    }
    try {
      await downloadXlsx(cbotFilename(name).replace(/\.png$/, ".xlsx"), sheets, locale)
    } catch {
      toast.error(t("cbot.excel.failed"))
    }
  }
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <Button type="button" variant="outline" size="sm" onClick={run} aria-label={t("cbot.excel.all")}>
          <HugeiconsIcon icon={Download04Icon} strokeWidth={1.75} />
          {t("cbot.download")}
        </Button>
      </TooltipTrigger>
      <TooltipContent>{t("cbot.excel.all")}</TooltipContent>
    </Tooltip>
  )
}
