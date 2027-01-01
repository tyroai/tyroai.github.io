import { Suspense, lazy, useState } from "react"
import { HugeiconsIcon } from "@hugeicons/react"
import Notification01Icon from "@hugeicons/core-free-icons/Notification01Icon"
import { useMsal } from "@azure/msal-react"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { Button } from "@/components/ui/button"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { Skeleton } from "@/components/ui/skeleton"
import { useLocale } from "@/hooks/useLocale"
import { useAlertCount } from "@/hooks/useUnreadAlerts"

const AlertsPanel = lazy(() => import("@/components/alerts/AlertsPanel"))
const AlertsMailDialog = lazy(() =>
  import("@/components/alerts/AlertsMailDialog").then((m) => ({ default: m.AlertsMailDialog })),
)

export function AlertsPopover() {
  const { t } = useLocale()
  const { accounts } = useMsal()
  const identity = accounts?.[0]?.username ?? ""
  const alertCount = useAlertCount()
  const [open, setOpen] = useState(false)
  const [mailPayload, setMailPayload] = useState(null)

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <Tooltip>
        <TooltipTrigger asChild>
          <PopoverTrigger asChild>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              aria-label={alertCount > 0 ? `${t("header.notifications")} ${alertCount > 99 ? "99+" : alertCount}` : t("header.notifications")}
              className="relative size-9 rounded-xl [&_svg]:!size-5 pointer-coarse:after:absolute pointer-coarse:after:-inset-1"
            >
              <HugeiconsIcon icon={Notification01Icon} />
              {
}
              {alertCount > 0 && (
                <span className="absolute top-0.5 right-0.5 grid h-[0.9375rem] min-w-[0.9375rem] place-items-center rounded-full bg-warning px-1 text-[0.5625rem] font-bold leading-none text-warning-foreground ring-2 ring-background">
                  {alertCount > 99 ? "99+" : alertCount}
                </span>
              )}
            </Button>
          </PopoverTrigger>
        </TooltipTrigger>
        <TooltipContent>{t("header.notifications")}</TooltipContent>
      </Tooltip>

      <PopoverContent
        align="end"
        size="lg"
        className="flex max-h-[min(26rem,calc(100dvh-8rem))] flex-col gap-0 overflow-hidden p-0 sm:max-h-[min(36rem,calc(100dvh-5rem))]"
      >
        <Suspense
          fallback={
            <div className="space-y-3 px-4 py-5">
              {[0, 1, 2].map((i) => (
                <div key={i} className="space-y-1.5">
                  <Skeleton className="h-3 w-1/2" />
                  <Skeleton className="h-3 w-3/4" />
                </div>
              ))}
            </div>
          }
        >
          <AlertsPanel
            identity={identity}
            onClose={() => setOpen(false)}
            onSendMail={setMailPayload}
          />
        </Suspense>
      </PopoverContent>

      {mailPayload && (
        <Suspense fallback={null}>
          <AlertsMailDialog
            open
            onClose={() => setMailPayload(null)}
            items={mailPayload.items}
            period={mailPayload.period}
            at={mailPayload.at}
          />
        </Suspense>
      )}
    </Popover>
  )
}
