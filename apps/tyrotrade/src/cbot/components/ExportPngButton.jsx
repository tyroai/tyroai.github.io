import { toast } from "sonner"
import { HugeiconsIcon } from "@hugeicons/react"
import Download04Icon from "@hugeicons/core-free-icons/Download04Icon"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { cbotFilename, exportChartPng, exportTablePng } from "@/cbot/lib/pngExport"
import { downloadXlsx } from "@/cbot/lib/excelExport"
import { useRegisterSheet } from "@/cbot/export/registry"
import { useLocale } from "@/hooks/useLocale"

export function ExportPngButton({ kind = "chart", containerRef, table, legend, title, subtitle, source, name }) {
  const { t, locale } = useLocale()
  const sheet = table ? { name: title, title, subtitle: table.subtitle ?? subtitle, source, columns: table.columns, rows: table.rows, strong: table.strong } : null
  useRegisterSheet(sheet)

  async function png() {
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

  async function excel() {
    try {
      await downloadXlsx(cbotFilename(name ?? title).replace(/\.png$/, ".xlsx"), [sheet], locale)
    } catch {
      toast.error(t("cbot.excel.failed"))
    }
  }

  return (
    <DropdownMenu>
      <Tooltip>
        <TooltipTrigger asChild>
          <DropdownMenuTrigger asChild>
            <Button type="button" variant="ghost" size="icon" aria-label={t("cbot.download")} className="cbot-png-btn">
              <HugeiconsIcon icon={Download04Icon} strokeWidth={1.75} />
            </Button>
          </DropdownMenuTrigger>
        </TooltipTrigger>
        <TooltipContent>{t("cbot.download")}</TooltipContent>
      </Tooltip>
      <DropdownMenuContent align="end">
        <DropdownMenuItem onSelect={png}>{t("cbot.png")}</DropdownMenuItem>
        {sheet ? <DropdownMenuItem onSelect={excel}>{t("cbot.excel")}</DropdownMenuItem> : null}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
