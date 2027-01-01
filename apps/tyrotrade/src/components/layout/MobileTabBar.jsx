import { HugeiconsIcon } from "@hugeicons/react"
import { motion } from "motion/react"
import MoreHorizontalIcon from "@hugeicons/core-free-icons/MoreHorizontalIcon"
import { useSidebar } from "@/components/ui/sidebar"
import { useLocale } from "@/hooks/useLocale"
import { useAccess } from "@/hooks/useAccess"
import { canOpenRoute } from "@/access"
import { cn } from "@/lib/utils"
import { navWorkspace, navOperations } from "./navItems"
import { CBOT_NAV_GROUPS } from "./cbotNav"
import { NONAGRO_NAV_GROUPS } from "./nonagroNav"

const MAX_TABS = 5
const TAB_KEY = { "nonagro-overview": "em-overview", "nonagro-vessels": "vessels", "nonagro-fixed-costs": "fixed-costs" }
const SPRING = { type: "spring", duration: 0.25, bounce: 0.15 }

function tick() {
  try {
    navigator.vibrate?.(6)
  } catch {
  }
}

function scrollPageToTop() {
  const main = document.getElementById("main-content")
  if (!main) return
  const smooth = !window.matchMedia("(prefers-reduced-motion: reduce)").matches
  for (const el of [main, ...main.querySelectorAll("*")]) {
    if (el.scrollTop > 0) el.scrollTo({ top: 0, behavior: smooth ? "smooth" : "auto" })
  }
}

function tabItems(app, access) {
  if (app === "cbot") return CBOT_NAV_GROUPS.flatMap((g) => g.items)
  if (app === "nonagro") {
    return NONAGRO_NAV_GROUPS.flatMap((g) => g.items).filter((i) =>
      canOpenRoute(access, i.permissionId ?? i.id),
    )
  }
  const home = navWorkspace.filter((i) => i.id === "dashboard")
  return [...home, ...navOperations.filter((i) => canOpenRoute(access, i.id))]
}

export function MobileTabBar({ app = "trade", activeId, onSelect }) {
  const { t } = useLocale()
  const access = useAccess()
  const { setOpenMobile } = useSidebar()

  const all = tabItems(app, access)
  if (all.length < 2) return null
  const overflow = all.length > MAX_TABS
  const tabs = overflow ? all.slice(0, MAX_TABS - 1) : all
  const moreActive = overflow && !tabs.some((i) => i.id === activeId)

  const cell = (key, { label, icon, active, onClick }) => (
    <li key={key} className="relative min-w-0 flex-1">
      {active && (
        <motion.span
          layoutId="tabbar-active"
          aria-hidden="true"
          className="absolute inset-0 rounded-[1.5rem] bg-brand/[0.11] dark:bg-brand/20"
          transition={SPRING}
        />
      )}
      <button
        type="button"
        onClick={onClick}
        aria-current={active ? "page" : undefined}
        data-press="none"
        className={cn(
          "group relative flex h-[3.375rem] w-full flex-col items-center justify-center rounded-[1.5rem] outline-none",
          "transition-colors duration-150 focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-brand/45",
          active ? "text-brand-ink" : "text-muted-foreground [@media(hover:hover)]:hover:text-foreground",
        )}
      >
        { }
        <span className="flex flex-col items-center gap-[0.1875rem] transition-transform duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] group-active:scale-[0.92]">
          <motion.span
            key={active ? "on" : "off"}
            initial={active ? { scale: 0.82 } : false}
            animate={{ scale: 1 }}
            transition={{ type: "spring", duration: 0.3, bounce: 0.45 }}
            className="grid place-items-center"
          >
            <HugeiconsIcon icon={icon} strokeWidth={active ? 2.1 : 1.7} className="size-[1.375rem]" aria-hidden="true" />
          </motion.span>
          <span className={cn("max-w-full truncate px-0.5 text-[0.6875rem] leading-none tracking-[-0.005em]", active ? "font-semibold" : "font-medium")}>
            {label}
          </span>
        </span>
      </button>
    </li>
  )

  return (
    <nav
      aria-label={t("tabbar.aria")}
      data-slot="mobile-tab-bar"
      className={cn(
        "pointer-events-none relative z-10 -mt-6 shrink-0 px-3 pt-6",
        "pb-[max(0.5rem,calc(env(safe-area-inset-bottom)-0.5rem))]",
        "bg-[linear-gradient(to_top,var(--background)_55%,transparent)]",
      )}
    >
      <ul
        className={cn(
          "pointer-events-auto mx-auto flex max-w-md items-stretch rounded-[1.75rem] p-1",
          "bg-card/80 backdrop-blur-xl backdrop-saturate-150",
          "ring-1 ring-foreground/[0.07] shadow-[0_10px_30px_-12px_rgb(15_23_42/0.35),0_1px_3px_rgb(15_23_42/0.08)]",
          "dark:ring-foreground/[0.1] dark:shadow-[0_10px_30px_-10px_rgb(0_0_0/0.7)]",
        )}
      >
        {tabs.map((item) =>
          cell(item.id, {
            label: t(`tabbar.${TAB_KEY[item.id] ?? item.id}`, t(item.labelKey)),
            icon: item.icon,
            active: item.id === activeId,
            onClick: () => {
              if (item.id === activeId) return scrollPageToTop()
              tick()
              onSelect?.(item.id)
            },
          }),
        )}
        {overflow &&
          cell("more", {
            label: t("tabbar.more"),
            icon: MoreHorizontalIcon,
            active: moreActive,
            onClick: () => setOpenMobile(true),
          })}
      </ul>
    </nav>
  )
}
