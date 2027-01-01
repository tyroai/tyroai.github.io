import AiArtIcon from "@hugeicons/core-free-icons/AiArtIcon"
import ContactBookIcon from "@hugeicons/core-free-icons/ContactBookIcon"
import TaskDaily01Icon from "@hugeicons/core-free-icons/TaskDaily01Icon"
import DashboardSquare01Icon from "@hugeicons/core-free-icons/DashboardSquare01Icon"
import DocumentValidationIcon from "@hugeicons/core-free-icons/DocumentValidationIcon"
import TaskDone01Icon from "@hugeicons/core-free-icons/TaskDone01Icon"
import Ticket01Icon from "@hugeicons/core-free-icons/Ticket01Icon"
import UserAccountIcon from "@hugeicons/core-free-icons/UserAccountIcon"
import { createElement, Suspense, useEffect } from "react"
import { useLocation, useNavigate } from "react-router-dom"
import { usePageAccess } from "@/hooks/usePageAccess"
import { DashboardSquare01Icon as AnimatedDashboardIcon } from "@/components/ui/dashboard-square-01"
import { toast } from "sonner"
import { placeToastStack } from "@/lib/toastAvoid"
import { motion } from "motion/react"
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
  useSidebar,
} from "@/components/ui/sidebar"
import { TyroLogo } from "@/components/brand/TyroLogo"
import { BrandText } from "@/components/brand/BrandText"
import { TyroAppSwitcher } from "@/tyro-brand/TyroAppSwitcher"
import { rememberReturn, sectionOf } from "@/lib/sections"
import { widgetSlot } from "@/lib/widgetSlots"
import { NavMain } from "./NavMain"
import { NavFavorites } from "./NavFavorites"
import { NavUser } from "./NavUser"
import { useLocale } from "@/hooks/useLocale"
import { useUnreadChangelog } from "@/hooks/useUnreadChangelog"

function SectionMenu({ section }) {
  const Menu = widgetSlot(`section-nav:${section}`)
  return <Suspense fallback={null}>{Menu && createElement(Menu)}</Suspense>
}

const navMain = [
  {
    id: "myspace",
    labelKey: "nav.myspace",
    icon: DashboardSquare01Icon,
    animatedIcon: AnimatedDashboardIcon,
    ready: true,
  },
  { id: "selfservice", labelKey: "nav.selfService", icon: UserAccountIcon, ready: true },
  { id: "approvals", labelKey: "nav.approvals", icon: DocumentValidationIcon, ready: true },
  { id: "tibot", labelKey: "nav.tibot", icon: Ticket01Icon, ready: true },
  { id: "feed", labelKey: "nav.feed", icon: AiArtIcon, ready: true, badge: "feed" },
  { id: "find", labelKey: "nav.find", icon: ContactBookIcon, ready: true },
  { id: "plan", labelKey: "nav.plan", icon: TaskDaily01Icon, ready: true },
  { id: "todo", labelKey: "nav.todo", icon: TaskDone01Icon, ready: true },
]

function showComingSoon(label, t) {
  placeToastStack()
  toast.custom(
    (id) => (
      <motion.div
        initial={{ opacity: 0, y: 56, scale: 0.88 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ type: "spring", stiffness: 360, damping: 22, mass: 0.9 }}
        className="pointer-events-auto flex w-[min(440px,calc(100vw-2rem))] items-start gap-3 rounded-2xl border border-border bg-card p-4 shadow-2xl ring-1 ring-brand/15 sm:gap-4 sm:p-5"
      >
        <motion.div
          initial={{ rotate: -25, scale: 0.6 }}
          animate={{ rotate: 0, scale: 1 }}
          transition={{ type: "spring", stiffness: 320, damping: 14, delay: 0.06 }}
          className="grid size-11 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-brand-from via-brand-via to-brand-to text-brand-on-ramp shadow-md"
        >
          <svg
            viewBox="0 0 24 24"
            width="22"
            height="22"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
          >
            <path
              d="M12 2v4M12 18v4M4.93 4.93l2.83 2.83M16.24 16.24l2.83 2.83M2 12h4M18 12h4M4.93 19.07l2.83-2.83M16.24 7.76l2.83-2.83"
              strokeLinecap="round"
            />
          </svg>
        </motion.div>
        <div className="flex-1 min-w-0">
          <p className="text-base font-semibold leading-tight">
            {t("construction.title").replace("{label}", label)}
          </p>
          <p className="mt-1.5 text-sm text-muted-foreground leading-snug">
            {t("construction.body")}
          </p>
        </div>
        <button
          type="button"
          onClick={() => toast.dismiss(id)}
          className="rounded-md px-2 py-1 text-sm font-medium text-muted-foreground transition hover:bg-muted hover:text-foreground"
        >
          {t("construction.dismiss")}
        </button>
      </motion.div>
    ),
    { duration: 5000 },
  )
}

export function AppSidebar({
  activeId,
  onSelectActiveId,
  onNewChat,
  onOpenChatWithAgent,
  ...props
}) {
  const { t } = useLocale()
  const { isMobile, setOpenMobile } = useSidebar()
  const unreadChangelog = useUnreadChangelog()
  const location = useLocation()
  const navigate = useNavigate()
  const section = sectionOf(location.pathname)
  useEffect(() => {
    if (!section) rememberReturn(location.pathname + location.search)
  }, [section, location.pathname, location.search])

  useEffect(() => {
    if (isMobile) setOpenMobile(false)
  }, [location.pathname, location.search, isMobile, setOpenMobile])

  const access = usePageAccess()
  const visibleNav = navMain.filter(
    (item) =>
      (item.id !== "feed" || access.feed) &&
      (item.id !== "find" || access.find) &&
      (item.id !== "myspace" || access.myspace) &&
      (item.id !== "todo" || access.todo) &&
      (item.id !== "plan" || access.plan) &&
      (item.id !== "selfservice" || access.selfService) &&
      (item.id !== "tibot" || access.tibot) &&
      (item.id !== "approvals" || access.approvals),
  )

  const handleSelect = (item) => {
    if (item.isExternal && item.href) {
      window.open(item.href, "_blank", "noopener,noreferrer")
      if (isMobile) setOpenMobile(false)
      return
    }
    if (item.ready) {
      onSelectActiveId?.(item.id)
      if (item.showConstructionToast) showComingSoon(t(item.labelKey), t)
      if (isMobile) setOpenMobile(false)
      return
    }
    showComingSoon(t(item.labelKey), t)
    if (isMobile) setOpenMobile(false)
  }


  return (
    <Sidebar variant="inset" collapsible="icon" {...props}>
      <SidebarHeader className="flex-row items-center gap-0.5">
        <a
          href="#"
          onClick={(e) => {
            e.preventDefault()
            if (section) navigate(section.home)
            else onSelectActiveId?.("myspace")
            if (isMobile) setOpenMobile(false)
          }}
          className="flex items-center gap-1.5 py-2 pl-[0.1875rem] pr-2 group-data-[collapsible=icon]:justify-center group-data-[collapsible=icon]:gap-0 group-data-[collapsible=icon]:px-0"
        >
          {
}
          <TyroLogo size={28} className="hidden size-7 shrink-0 group-data-[collapsible=icon]:block group-data-[collapsible=icon]:-translate-x-px" aria-hidden="true" />
          <span className="flex max-w-[12.5rem] overflow-x-clip opacity-100 transition-[opacity,max-width] duration-200 ease-linear group-data-[collapsible=icon]:max-w-0 group-data-[collapsible=icon]:opacity-0">
            <BrandText suffix={section?.suffix} className="h-[18px]" />
          </span>
        </a>
        <span className="ml-auto pr-1 group-data-[collapsible=icon]:hidden">
          <TyroAppSwitcher current={section ? (section.key === "rm" ? "project" : "ticket") : "tyro"} navigate={navigate} />
        </span>
      </SidebarHeader>
      <SidebarContent>
        {section ? (
          <SectionMenu section={section.key} />
        ) : (
          <>
            <NavMain
              items={visibleNav}
              activeId={activeId}
              onSelect={handleSelect}
              onQuickAction={onNewChat}
            />
            {
}
            <NavFavorites onOpenChat={onOpenChatWithAgent} />
          </>
        )}
        {
}
        <div className="sticky bottom-0 z-10 mt-auto bg-sidebar">
          {
}
          <div
            aria-hidden="true"
            className="mx-3 my-0.5 h-px bg-gradient-to-r from-transparent via-sidebar-border to-transparent group-data-[collapsible=icon]:hidden"
          />
        </div>
      </SidebarContent>
      <SidebarFooter>
        {
}
        <NavUser unreadChangelog={unreadChangelog} />
      </SidebarFooter>
    </Sidebar>
  )
}
