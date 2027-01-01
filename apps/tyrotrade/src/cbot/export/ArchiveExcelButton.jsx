import { useState } from "react"
import { toast } from "sonner"
import { HugeiconsIcon } from "@hugeicons/react"
import Download04Icon from "@hugeicons/core-free-icons/Download04Icon"
import { Button } from "@/components/ui/button"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { loadCbotFile } from "@/cbot/data/useCbotData"
import { PRODUCT_COVERAGE } from "@/cbot/products"
import { loadWasdeArchive, mergeWasde } from "@/cbot/modules/wasde/archive"
import { useLocale } from "@/hooks/useLocale"

export function ArchiveExcelButton({ product }) {
  const { t } = useLocale()
  const [busy, setBusy] = useState(false)
  async function run() {
    setBusy(true)
    try {
      const { downloadArchive } = await import("./archiveWorkbook")
      const ok = await downloadArchive(product, { loadFile: loadCbotFile, loadArchive: loadWasdeArchive, merge: mergeWasde })
      if (!ok) toast.info(t("cbot.archive.none"))
    } catch {
      toast.error(t("cbot.excel.failed"))
    } finally {
      setBusy(false)
    }
  }
  if (!PRODUCT_COVERAGE.exportSales.includes(product)) return null
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <Button type="button" variant="outline" size="sm" onClick={run} disabled={busy} aria-busy={busy}
          aria-label={t("cbot.archive.hint")} className="cbot-head-btn">
          <HugeiconsIcon icon={Download04Icon} strokeWidth={1.75} />
          {t("cbot.archive.label")}
        </Button>
      </TooltipTrigger>
      <TooltipContent>{t("cbot.archive.hint")}</TooltipContent>
    </Tooltip>
  )
}
