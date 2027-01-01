import { useState } from "react"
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
import { BoardEditToggle } from "./BoardEditToggle"
import { DockToggle } from "./DockToggle"
import { BellPopover } from "@/components/common/bell/BellPopover"
import { LiveTranslateGate } from "@/components/layout/live-translate/LiveTranslateGate"
import { VoiceNoteHost } from "@/components/voicenote/VoiceNoteHost"
import { ControlCenterGate } from "./control/ControlCenterGate"
import { DatasetSwitcher } from "@demo/ui/DatasetSwitcher"
import { HeaderWidgetsGate } from "./headerWidgets/HeaderWidgetsGate"
import { RadioFaceGate } from "./headerWidgets/RadioFaceGate"
import { FocusTimerGate } from "@/features/widgets/focustimer/FocusTimerGate"
import { useHeaderWidgets } from "./headerWidgets/headerStore"
import { useLocale } from "@/hooks/useLocale"
import { useIsMobile } from "@/hooks/use-mobile"
import { usePageTitle } from "@/hooks/usePageTitle"

function PremiumSidebarTrigger() {
  const { toggleSidebar } = useSidebar()
  const { t } = useLocale()
  return (
    <Button
      type="button"
      variant="ghost"
      size="icon"
      onClick={toggleSidebar}
      data-tour="nav-trigger"
      aria-label={t("nav.toggleSidebar")}
      className="-ml-1 size-9 shrink-0 rounded-xl [&_svg]:!size-5 text-muted-foreground hover:text-foreground relative pointer-coarse:after:absolute pointer-coarse:after:-inset-1"
    >
      <HugeiconsIcon icon={SidebarLeftIcon} />
    </Button>
  )
}

const PAGE_LABEL_KEY = {
  dashboard: "nav.dashboard",
  chat: "nav.chat",
  feed: "nav.feed",
  find: "nav.find",
  myspace: "nav.myspace",
  todo: "nav.todo",
  plan: "nav.plan",
  selfservice: "nav.selfService",
  selfservicev2: "nav.selfServiceV2",
  tibot: "nav.tibot",
  tyrotibot: "nav.tyroTicket",
  approvals: "nav.approvals",
  widgets: "nav.widgets",
  settings: "nav.settings",
  help: "nav.help",
  profile: "nav.profile",
  security: "nav.security",
  "whats-new": "nav.whatsNew",
  rm: "nav.rm",
}

export function Header({ activeId = "myspace", onOpenSearch, onToggleDock, dockOpen }) {
  const { t } = useLocale()
  const isMobile = useIsMobile()
  const pageLabelKey = PAGE_LABEL_KEY[activeId] ?? "nav.myspace"
  usePageTitle(t(pageLabelKey))
  const [free, setFree] = useState(null)
  const radioInTray = useHeaderWidgets().items.includes("radio")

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

        <Breadcrumb className="min-w-0">
          {
}
          <BreadcrumbList className="min-w-0 flex-nowrap text-sm">
            <BreadcrumbItem className="hidden lg:flex items-center">
              { }
              <a
                href="#"
                className="font-medium text-foreground transition-opacity hover:opacity-80"
              >
                tyro
              </a>
            </BreadcrumbItem>
            <BreadcrumbSeparator className="hidden lg:block [&>svg]:size-3.5 text-muted-foreground/60" />
            { }
            <BreadcrumbItem className="min-w-0">
              <BreadcrumbPage className="truncate font-medium">{t(pageLabelKey)}</BreadcrumbPage>
            </BreadcrumbItem>
          </BreadcrumbList>
        </Breadcrumb>

        {
}
        <span ref={setFree} aria-hidden="true" className="-ms-1.5 min-w-0 flex-1 sm:-ms-3" />

        <HeaderSearch onOpen={onOpenSearch} />

        <button
          type="button"
          onClick={onOpenSearch}
          data-tour="search"
          aria-label={t("header.searchAria")}
          className="ml-auto sm:hidden grid shrink-0 place-items-center size-10 rounded-xl text-muted-foreground hover:bg-accent hover:text-foreground transition relative pointer-coarse:after:absolute pointer-coarse:after:-inset-0.5"
        >
          <HugeiconsIcon icon={Search01Icon} className="size-5" />
        </button>

        { }
        <HeaderWidgetsGate free={free} />
        { }
        <FocusTimerGate />

        {
}
        {activeId === "widgets" && <BoardEditToggle labelKey="header.editBoard" />}
        { }
        {!radioInTray && <RadioFaceGate />}
        {
}
        { }
        <LiveTranslateGate />
        <VoiceNoteHost />
        { }
        <DatasetSwitcher />
        <ControlCenterGate />
        <BellPopover />
        {
}
        { }
        {!isMobile && <DockToggle open={dockOpen} onToggle={onToggleDock} />}
      </div>
    </header>
  )
}
