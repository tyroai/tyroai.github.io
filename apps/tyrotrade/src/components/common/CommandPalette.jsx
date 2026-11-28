import { HugeiconsIcon } from "@hugeicons/react"
import Add01Icon from "@hugeicons/core-free-icons/Add01Icon"
import AiChat02Icon from "@hugeicons/core-free-icons/AiChat02Icon"
import ChartLineData01Icon from "@hugeicons/core-free-icons/ChartLineData01Icon"
import ClipboardIcon from "@hugeicons/core-free-icons/ClipboardIcon"
import Coins02Icon from "@hugeicons/core-free-icons/Coins02Icon"
import CompassIcon from "@hugeicons/core-free-icons/CompassIcon"
import DashboardSquare01Icon from "@hugeicons/core-free-icons/DashboardSquare01Icon"
import HelpCircleIcon from "@hugeicons/core-free-icons/HelpCircleIcon"
import LanguageCircleIcon from "@hugeicons/core-free-icons/LanguageCircleIcon"
import Moon01Icon from "@hugeicons/core-free-icons/Moon01Icon"
import SecurityCheckIcon from "@hugeicons/core-free-icons/SecurityCheckIcon"
import DatabaseIcon from "@hugeicons/core-free-icons/DatabaseIcon"
import UserCircleIcon from "@hugeicons/core-free-icons/UserCircleIcon"
import SparklesIcon from "@hugeicons/core-free-icons/SparklesIcon"
import Notification01Icon from "@hugeicons/core-free-icons/Notification01Icon"
import Sun01Icon from "@hugeicons/core-free-icons/Sun01Icon"
import {
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandSeparator,
} from "@/components/ui/command"
import { useLocale } from "@/hooks/useLocale"
import { useAccess } from "@/hooks/useAccess"
import { canOpenRoute } from "@/access"
import { searchPagesFor } from "@/components/layout/cbotNav"
import { useTheme } from "@/hooks/useTheme"

// Pages mirror what the sidebar shows (navMain + navSecondary), PLUS
// "Profilim" — that one is reached from the user menu rather than the
// sidebar, and leaving it out of search would make the app's own account
// page the only unsearchable route. External items live in their own group
// below so Cmd+K still finds them but the visual grouping signals they
// leave the SPA. Keep these in sync with src/components/layout/Sidebar.jsx
// + HeaderSearch.jsx.
const PAGES = [
  { id: "dashboard", path: "/dashboard", labelKey: "nav.dashboard", icon: DashboardSquare01Icon },
  { id: "chat", path: "/chat", labelKey: "nav.chat", icon: AiChat02Icon },
  { id: "vessels", path: "/vessels", labelKey: "nav.vessels", icon: CompassIcon },
  { id: "em-overview", path: "/em-overview", labelKey: "nav.emOverview", icon: ChartLineData01Icon },
  { id: "fixed-costs", path: "/fixed-costs", labelKey: "nav.fixedCosts", icon: Coins02Icon },
  { id: "data", path: "/data", labelKey: "nav.data", icon: ClipboardIcon },
  { id: "profile", path: "/profile", labelKey: "profile.title", icon: UserCircleIcon },
  { id: "whats-new", path: "/whats-new", labelKey: "whatsNew.title", icon: SparklesIcon },
  { id: "notifications", path: "/notifications", labelKey: "notif.title", icon: Notification01Icon },
  { id: "security", path: "/security", labelKey: "nav.security", icon: SecurityCheckIcon },
  { id: "definitions", path: "/definitions", labelKey: "nav.definitions", icon: DatabaseIcon },
  { id: "help", path: "/help", labelKey: "nav.help", icon: HelpCircleIcon },
]


/**
 * Yetkisiz sayfa aramada ve komut paletinde ÇIKMAZ.
 *
 * Bu iki yüzey en kolay atlanan yerlerdir: sidebar süzülse bile burada
 * kalan bir girdi, kullanıcıyı "yetkiniz yok" sayfasına götüren bir
 * kısayol olurdu — ve arama sonuçları, bir sayfanın var olduğunu menüden
 * daha yüksek sesle söyler. Süzgeç sidebar/launcher ile aynı fonksiyon.
 */
export function CommandPalette({ app = "trade", open, onOpenChange, onNavigate, onNewChat }) {
  const { t, toggle: toggleLocale } = useLocale()
  const access = useAccess()
  const visiblePages = searchPagesFor(app, PAGES).filter((p) => canOpenRoute(access, p.id))
  const { theme, toggle: toggleTheme } = useTheme()

  const close = () => onOpenChange?.(false)

  const go = (path) => {
    onNavigate?.(path)
    close()
  }

  return (
    <CommandDialog open={open} onOpenChange={onOpenChange} title={t("cmd.placeholder")}>
      <CommandInput placeholder={t("cmd.placeholder")} />
      <CommandList>
        <CommandEmpty>{t("cmd.empty")}</CommandEmpty>

        <CommandGroup heading={t("cmd.groupPages")}>
          {visiblePages.map((p) => (
            <CommandItem
              key={p.id}
              value={t(p.labelKey)}
              onSelect={() => go(p.path)}
            >
              <HugeiconsIcon icon={p.icon} size={16} strokeWidth={1.5} />
              <span className="font-medium">{t(p.labelKey)}</span>
            </CommandItem>
          ))}
        </CommandGroup>
        <CommandSeparator />

        <CommandGroup heading={t("cmd.groupActions")}>
          {app !== "cbot" && (
          <CommandItem
            value={t("nav.quickAction")}
            onSelect={() => {
              onNewChat?.()
              close()
            }}
          >
            <HugeiconsIcon icon={Add01Icon} size={16} strokeWidth={1.5} />
            <span>{t("nav.quickAction")}</span>
          </CommandItem>
          )}
          <CommandItem
            onSelect={() => {
              toggleTheme()
              close()
            }}
          >
            <HugeiconsIcon icon={theme === "dark" ? Sun01Icon : Moon01Icon} size={16} strokeWidth={1.5} />
            {t("cmd.actionToggleTheme")}
          </CommandItem>
          <CommandItem
            onSelect={() => {
              toggleLocale()
              close()
            }}
          >
            <HugeiconsIcon icon={LanguageCircleIcon} size={16} strokeWidth={1.5} />
            {t("cmd.actionToggleLocale")}
          </CommandItem>
        </CommandGroup>
      </CommandList>
    </CommandDialog>
  )
}
