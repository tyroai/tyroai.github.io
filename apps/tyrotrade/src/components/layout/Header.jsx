import { lazy, Suspense } from "react"
import { HugeiconsIcon } from "@hugeicons/react"
import Search01Icon from "@hugeicons/core-free-icons/Search01Icon"
import SidebarLeftIcon from "@hugeicons/core-free-icons/SidebarLeftIcon"
import { useSidebar } from "@/components/ui/sidebar"
import { Button } from "@/components/ui/button"
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb"
import { HeaderSearch } from "@/components/common/HeaderSearch"
import { CalendarPopover } from "@/components/common/CalendarPopover"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { MailPopover } from "@/components/common/MailPopover"
import { AlertsPopover } from "@/components/common/AlertsPopover"
import { FilesPopover } from "@/components/common/FilesPopover"
import { useLocale } from "@/hooks/useLocale"
import { useIsMobile } from "@/hooks/use-mobile"
import { PAGE_LABEL_KEY } from "@/lib/pageLabels"
import { cn } from "@/lib/utils"

const BrandOrb = lazy(() => import("@/components/brand/BrandOrb").then((m) => ({ default: m.BrandOrb })))
const CbotHeaderTools = lazy(() => import("@/cbot/components/HeaderTools").then((m) => ({ default: m.HeaderTools })))

function PremiumSidebarTrigger() {
  const { toggleSidebar } = useSidebar()
  const { t } = useLocale()
  return (
    <Button
      type="button"
      variant="ghost"
      size="icon"
      onClick={toggleSidebar}
      aria-label={t("nav.toggleSidebar")}
      className="-ml-1 size-9 shrink-0 rounded-xl [&_svg]:!size-5 text-muted-foreground hover:text-foreground relative pointer-coarse:after:absolute pointer-coarse:after:-inset-1"
    >
      <HugeiconsIcon icon={SidebarLeftIcon} />
    </Button>
  )
}

export function Header({
  activeId = "dashboard",
  app = "trade",
  onOpenSearch,
  onNavigate,
  onNewChat,
  onToggleDock,
  dockOpen,
  showOfficePanels = false,
}) {
  const { t } = useLocale()
  const isPhone = useIsMobile()
  const pageLabelKey = PAGE_LABEL_KEY[activeId] ?? "nav.dashboard"

  return (
    <header
      data-slot="app-header"
      className="group-has-data-[collapsible=icon]/sidebar-wrapper:h-12 flex h-14 pwa:h-11 shrink-0 items-center gap-2 border-b transition-[width,height] ease-linear bg-background"
    >
      {
}
      <div className="flex w-full items-center gap-1.5 px-3 pb-px sm:gap-3 sm:px-4 lg:px-6">
        <PremiumSidebarTrigger />

        <span className="h-5 w-px shrink-0 bg-border/70 rounded-full" aria-hidden="true" />

        {
}
        <Breadcrumb className="min-w-0">
          <BreadcrumbList className="min-w-0 flex-nowrap text-sm">
            <BreadcrumbItem className="hidden lg:flex items-center">
              <a
                href="#"
                className="font-medium text-foreground transition-opacity hover:opacity-80"
              >
                {app === "cbot" ? t("app.cbot") : app === "nonagro" ? t("app.nonagro") : "tyro Trade"}
              </a>
            </BreadcrumbItem>
            <BreadcrumbSeparator className="hidden lg:block [&>svg]:size-3.5 text-muted-foreground/60" />
            <BreadcrumbItem className="min-w-0">
              <BreadcrumbPage className="truncate font-medium">{t(pageLabelKey)}</BreadcrumbPage>
            </BreadcrumbItem>
          </BreadcrumbList>
        </Breadcrumb>

        <HeaderSearch app={app} onNavigate={onNavigate} onNewChat={onNewChat} />

        <button
          type="button"
          onClick={onOpenSearch}
          aria-label={t("header.searchAria")}
          className="ml-auto sm:hidden grid shrink-0 place-items-center size-10 rounded-xl text-muted-foreground hover:bg-accent hover:text-foreground transition relative pointer-coarse:after:absolute pointer-coarse:after:-inset-0.5"
        >
          <HugeiconsIcon icon={Search01Icon} className="size-5" />
        </button>

        { }
        {app === "cbot" && (
          <Suspense fallback={null}>
            <CbotHeaderTools />
          </Suspense>
        )}

        {showOfficePanels && (
          <>
            <MailPopover />
            <CalendarPopover />
            <FilesPopover />
          </>
        )}
        { }
        {app !== "cbot" && <AlertsPopover />}
        {
}
        {app !== "cbot" && (
        <Tooltip>
          <TooltipTrigger asChild>
            <Button
              type="button"
              variant="ghost"
              aria-label={isPhone ? t("nav.chat") : t("chatDock.toggle")}
              aria-pressed={isPhone ? undefined : dockOpen}
              onClick={isPhone ? () => onNavigate?.("/chat") : onToggleDock}
              className={cn(
                "relative inline-flex",
                "size-9 shrink-0 rounded-full p-0 pointer-coarse:after:absolute pointer-coarse:after:-inset-0.5",
                dockOpen && "ring-2 ring-brand/45",
              )}
            >
              <span aria-hidden="true" inert className="pointer-events-none grid place-items-center">
                <Suspense fallback={<span className="block size-6 rounded-full bg-foreground/10" />}>
                  <BrandOrb surface="chat" state="idle" size={24} />
                </Suspense>
              </span>
            </Button>
          </TooltipTrigger>
          <TooltipContent>{t("chatDock.toggle")}</TooltipContent>
        </Tooltip>
        )}
      </div>
    </header>
  )
}
