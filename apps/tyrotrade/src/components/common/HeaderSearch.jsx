import { useState } from "react"
import { HugeiconsIcon } from "@hugeicons/react"
import Add01Icon from "@hugeicons/core-free-icons/Add01Icon"
import AiChat02Icon from "@hugeicons/core-free-icons/AiChat02Icon"
import ChartLineData01Icon from "@hugeicons/core-free-icons/ChartLineData01Icon"
import ClipboardIcon from "@hugeicons/core-free-icons/ClipboardIcon"
import Coins02Icon from "@hugeicons/core-free-icons/Coins02Icon"
import CompassIcon from "@hugeicons/core-free-icons/CompassIcon"
import DashboardSquare01Icon from "@hugeicons/core-free-icons/DashboardSquare01Icon"
import HelpCircleIcon from "@hugeicons/core-free-icons/HelpCircleIcon"
import LanguageSquareIcon from "@hugeicons/core-free-icons/LanguageSquareIcon"
import Moon02Icon from "@hugeicons/core-free-icons/Moon02Icon"
import Search01Icon from "@hugeicons/core-free-icons/Search01Icon"
import SecurityCheckIcon from "@hugeicons/core-free-icons/SecurityCheckIcon"
import DatabaseIcon from "@hugeicons/core-free-icons/DatabaseIcon"
import UserCircleIcon from "@hugeicons/core-free-icons/UserCircleIcon"
import SparklesIcon from "@hugeicons/core-free-icons/SparklesIcon"
import Notification01Icon from "@hugeicons/core-free-icons/Notification01Icon"
import Sun03Icon from "@hugeicons/core-free-icons/Sun03Icon"
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover"
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandSeparator,
} from "@/components/ui/command"
import { useLocale } from "@/hooks/useLocale"
import { useAccess } from "@/hooks/useAccess"
import { cn } from "@/lib/utils"
import { canOpenRoute } from "@/access"
import { searchPagesFor } from "@/components/layout/cbotNav"
import { useTheme } from "@/hooks/useTheme"

// Keep in sync with src/components/layout/Sidebar.jsx + CommandPalette.jsx.
// "Profilim" is here too even though it has no sidebar entry (it is reached
// from the user menu): the account page should not be the one route search
// cannot find. External group below mirrors the Copilot sidebar entry —
// same URL, same new-tab behavior, same external arrow hint.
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
export function HeaderSearch({ app = "trade", onNavigate, onNewChat }) {
  const { t, toggle: toggleLocale } = useLocale()
  const access = useAccess()
  const visiblePages = searchPagesFor(app, PAGES).filter((p) => canOpenRoute(access, p.id))
  const { theme, toggle: toggleTheme } = useTheme()
  const [open, setOpen] = useState(false)
  const compact = app === "cbot"

  const go = (path) => {
    onNavigate?.(path)
    setOpen(false)
  }

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button
          type="button"
          aria-label={t("header.searchAria")}
          className={cn(
            "ml-auto hidden sm:flex items-center h-9 rounded-xl border border-input/80 bg-background/60 text-sm text-muted-foreground hover:bg-accent hover:text-foreground hover:border-input transition shadow-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
            // CBOT: yenile düğmesi gibi kare simge; tıklayınca sola doğru genişleyip arama kutusu olur (sağ kenar sabit).
            compact
              ? cn("justify-center overflow-hidden transition-[width,background-color,border-color,color] duration-300 ease-out motion-reduce:transition-none", open ? "w-64 justify-start gap-2 px-3" : "w-9 px-0")
              : "gap-2 px-3 sm:w-56 lg:w-72",
          )}
        >
          <HugeiconsIcon icon={Search01Icon} className="size-5 shrink-0" />
          {compact && !open ? null : <span className="flex-1 text-left truncate">{t("header.search")}</span>}
        </button>
      </PopoverTrigger>
      <PopoverContent
        align="end"
        size="md"
        className="overflow-hidden p-0"
      >
        <Command className="[&_[cmdk-group-heading]]:text-muted-foreground [&_[cmdk-group-heading]]:px-2 [&_[cmdk-group-heading]]:font-medium [&_[cmdk-group]]:px-2 [&_[cmdk-input]]:h-10 [&_[cmdk-item]]:px-2 [&_[cmdk-item]]:py-2.5 [&_[cmdk-item]_svg]:h-4 [&_[cmdk-item]_svg]:w-4">
          <CommandInput placeholder={t("header.search")} />
          <CommandList>
            <CommandEmpty>{t("cmd.empty")}</CommandEmpty>

            <CommandGroup heading={t("cmd.groupPages")}>
              {visiblePages.map((p) => (
                <CommandItem
                  key={p.id}
                  value={t(p.labelKey)}
                  onSelect={() => go(p.path)}
                >
                  <HugeiconsIcon icon={p.icon} />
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
                  setOpen(false)
                }}
              >
                <HugeiconsIcon icon={Add01Icon} />
                <span>{t("nav.quickAction")}</span>
              </CommandItem>
              )}
              <CommandItem onSelect={() => { toggleTheme(); setOpen(false) }}>
                <HugeiconsIcon icon={theme === "dark" ? Sun03Icon : Moon02Icon} />
                {t("cmd.actionToggleTheme")}
              </CommandItem>
              <CommandItem onSelect={() => { toggleLocale(); setOpen(false) }}>
                <HugeiconsIcon icon={LanguageSquareIcon} />
                {t("cmd.actionToggleLocale")}
              </CommandItem>
            </CommandGroup>
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  )
}
