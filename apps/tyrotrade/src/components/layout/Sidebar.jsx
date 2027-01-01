import { toast } from "sonner"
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
import { NavMain } from "./NavMain"
import { NavApps } from "./NavApps"
import { TyroAppSwitcher } from "@/tyro-brand/TyroAppSwitcher.jsx"
import { CbotBrandText } from "@/components/brand/CbotBrandText"
import { EnergyBrandText } from "@/components/brand/EnergyBrandText"
import { CBOT_NAV_GROUPS } from "./cbotNav"
import { NONAGRO_NAV_GROUPS } from "./nonagroNav"
import { useUnreadChangelog } from "@/hooks/useUnreadChangelog"
import { NavUser } from "./NavUser"
import { useLocale } from "@/hooks/useLocale"
import { useAccess } from "@/hooks/useAccess"
import { canOpenRoute } from "@/access"
import { navWorkspace, navOperations } from "./navItems"



function showComingSoon(label, t) {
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
          className="grid size-11 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-brand-from via-brand-via to-brand-to text-white shadow-md"
        >
          <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M12 2v4M12 18v4M4.93 4.93l2.83 2.83M16.24 16.24l2.83 2.83M2 12h4M18 12h4M4.93 19.07l2.83-2.83M16.24 7.76l2.83-2.83" strokeLinecap="round" />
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

const HOME_ID = { trade: "dashboard", cbot: "cbot-dashboard", nonagro: "nonagro-fixed-costs" }

export function AppSidebar({ activeId, onSelectActiveId, onNewChat, app = "trade", ...props }) {
  const { t } = useLocale()
  const { isMobile, setOpenMobile } = useSidebar()
  const access = useAccess()

  const visibleOperations = navOperations.filter((item) => canOpenRoute(access, item.id))
  const nonagroGroups = NONAGRO_NAV_GROUPS.map((g) => ({
    ...g,
    items: g.items.filter((item) => canOpenRoute(access, item.permissionId ?? item.id)),
  })).filter((g) => g.items.length > 0)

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

  const unreadChangelog = useUnreadChangelog()


  return (
    <Sidebar variant="inset" collapsible="icon" {...props}>
      <SidebarHeader>
        { }
        <div className="flex items-center justify-start gap-0.5 pr-1 group-data-[collapsible=icon]:flex-col group-data-[collapsible=icon]:gap-1 group-data-[collapsible=icon]:pr-0">
          <a
            href="#"
            onClick={(e) => {
              e.preventDefault()
              onSelectActiveId?.(HOME_ID[app] ?? "dashboard")
              if (isMobile) setOpenMobile(false)
            }}
            className="flex min-w-0 items-center gap-1.5 py-2 pl-[0.1875rem] pr-2 group-data-[collapsible=icon]:justify-center group-data-[collapsible=icon]:px-0"
          >
            {
}
            <TyroLogo size={24} className="hidden size-6 shrink-0 group-data-[collapsible=icon]:block" aria-hidden="true" />
            <span className="flex max-w-[12.5rem] overflow-x-clip items-center opacity-100 transition-[opacity,max-width] duration-200 ease-linear group-data-[collapsible=icon]:max-w-0 group-data-[collapsible=icon]:opacity-0">
              {app === "cbot" ? (
                <CbotBrandText className="h-4" />
              ) : app === "nonagro" ? (
                <EnergyBrandText className="h-4" />
              ) : (
                <BrandText />
              )}
            </span>
          </a>
          <TyroAppSwitcher current="trade" />
        </div>
      </SidebarHeader>
      <SidebarContent>
        {app === "cbot" ? (
          CBOT_NAV_GROUPS.map((g) => (
            <NavMain
              key={g.group}
              items={g.items}
              activeId={activeId}
              onSelect={handleSelect}
              labelKey={g.labelKey}
            />
          ))
        ) : app === "nonagro" ? (
          nonagroGroups.map((g) => (
            <NavMain
              key={g.group}
              items={g.items}
              activeId={activeId}
              onSelect={handleSelect}
              labelKey={g.labelKey}
            />
          ))
        ) : (
          <>
            <NavMain
              items={navWorkspace}
              activeId={activeId}
              onSelect={handleSelect}
              onQuickAction={onNewChat}
              labelKey="nav.workspace"
            />
            {
}
            {visibleOperations.length > 0 && (
              <NavMain
                items={visibleOperations}
                activeId={activeId}
                onSelect={handleSelect}
                labelKey="nav.operations"
              />
            )}
            <NavApps />
          </>
        )}
        { }
        <div className="mt-auto">
          <div
            aria-hidden="true"
            className="mx-3 my-0.5 h-px bg-gradient-to-r from-transparent via-sidebar-border to-transparent group-data-[collapsible=icon]:hidden"
          />
        </div>
      </SidebarContent>
      <SidebarFooter>
        <NavUser unreadChangelog={unreadChangelog} />
      </SidebarFooter>
    </Sidebar>
  )
}
