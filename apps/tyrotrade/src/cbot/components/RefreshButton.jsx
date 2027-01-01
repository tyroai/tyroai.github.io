import { useState } from "react"
import { toast } from "sonner"
import { HugeiconsIcon } from "@hugeicons/react"
import RotateClockwiseIcon from "@hugeicons/core-free-icons/RotateClockwiseIcon"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { fetchBehindNow } from "@/cbot/data/liveRefresh"
import { loadCbotFile, refreshCbotData, useCbotData } from "@/cbot/data/useCbotData"
import { sourceRows } from "@/cbot/lib/schedule/status"
import { formatStamp, latestFetch, liveOutcome, refreshOutcome, shortSourceName } from "@/cbot/lib/refresh"
import { useLocale } from "@/hooks/useLocale"
import { cn } from "@/lib/utils"

export function RefreshButton() {
  const { t } = useLocale()
  const manifest = useCbotData("manifest")
  const [busy, setBusy] = useState(false)

  async function readLive() {
    const published = await loadCbotFile("manifest").catch(() => null)
    const behind = sourceRows(published, new Date()).filter((r) => r.behind)
    if (!behind.length) return false
    const name = (id) => shortSourceName(t(`cbot.dashboard.src.${id}`))
    let results
    try {
      results = await fetchBehindNow()
    } catch {
      toast.error(t("cbot.refresh.live.failed"), { description: t("cbot.refresh.live.failedNote") })
      return true
    }
    const { updated, notYet, failed } = liveOutcome(results)
    const list = (ids) => ids.map(name).join(", ")
    if (updated.length) toast.success(t("cbot.refresh.live.updated"), { description: list(updated) })
    else if (failed.length) toast.error(t("cbot.refresh.live.failed"), { description: `${list(failed)}. ${t("cbot.refresh.live.failedNote")}` })
    else toast(t("cbot.refresh.live.notYet"), { description: `${list(notYet)}: ${t("cbot.refresh.live.notYetNote")}` })
    return true
  }

  async function run() {
    if (busy) return
    setBusy(true)
    try {
      const before = latestFetch(manifest.data)
      const { failed } = await refreshCbotData()
      if (!failed.length && (await readLive())) return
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
        {
}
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
        { }
        <div className="grid gap-0.5">
          <span>{t("cbot.refresh.label")}</span>
          {last ? <span className="opacity-70">{t("cbot.refresh.stamp", { date: formatStamp(last) })}</span> : null}
        </div>
      </TooltipContent>
    </Tooltip>
  )
}
