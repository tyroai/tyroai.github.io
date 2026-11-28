import { useNavigate } from "react-router-dom"
import { toast } from "sonner"
import { HugeiconsIcon } from "@hugeicons/react"
import ArrowLeftRightIcon from "@hugeicons/core-free-icons/ArrowLeftRightIcon"
import LockKeyIcon from "@hugeicons/core-free-icons/LockKeyIcon"
import Tick02Icon from "@hugeicons/core-free-icons/Tick02Icon"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { PERMISSIONS, can } from "@/access"
import { BrandText } from "@/components/brand/BrandText"
import { CbotBrandText } from "@/components/brand/CbotBrandText"
import { EnergyBrandText } from "@/components/brand/EnergyBrandText"
import { TyroLogo } from "@/components/brand/TyroLogo"
import { CBOT_HOME } from "@/cbot/routes"
import { NONAGRO_HOME } from "@/nonagro/routes"
import { energyHomeFor } from "@/lib/landing"
import { useAccess } from "@/hooks/useAccess"
import { useLocale } from "@/hooks/useLocale"
import { usePalette } from "@/hooks/usePalette"
import { useTheme } from "@/hooks/useTheme"
import { logoTonesFor } from "@/lib/paletteLogo"
import { cn } from "@/lib/utils"

// Satırdaki ad, kenar çubuğunun sol üstündeki yazının aynısı (izlenmiş harfler, uygulamanın kendi renkleri).
const WORDMARK = { trade: BrandText, cbot: CbotBrandText, nonagro: EnergyBrandText }

const APPS = [
  { id: "trade", labelKey: "app.menu.trade", hintKey: "app.trade.hint", home: "/dashboard" },
  { id: "cbot", labelKey: "app.menu.cbot", hintKey: "app.cbot.hint", home: CBOT_HOME },
  { id: "nonagro", labelKey: "app.menu.nonagro", hintKey: "app.nonagro.hint", home: NONAGRO_HOME },
]

/**
 * Uygulama geçişi: marka adının yanındaki ok düğmesi, açılan listeden tyroTrade ↔ tyroCbot ↔
 * tyroEnergy. CBOT'a yetkisi olmayan satırı görür ama geçemez, uyarı alır (kapı `cbot.view`).
 * tyroEnergy (pilot) yetkisi olmayana HİÇ görünmez (kapı `nonagro.view`).
 */
export function AppSwitcher({ app, className }) {
  const { t, locale } = useLocale()
  const navigate = useNavigate()
  const access = useAccess()
  const cbotAllowed = can(access, PERMISSIONS.CBOT_VIEW)
  const nonagroAllowed = can(access, PERMISSIONS.NONAGRO_VIEW)
  const apps = APPS.filter((item) => item.id !== "nonagro" || nonagroAllowed)
  const { appPalettes } = usePalette()
  const { theme } = useTheme()

  function pick(item) {
    if (item.id === "cbot" && !cbotAllowed) {
      toast.warning(t("cbot.switch.denied"), { description: t("cbot.switch.deniedHint") })
      return
    }
    if (item.id !== app) navigate(item.id === "nonagro" ? energyHomeFor(access) : item.home)
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          aria-label={t("app.switch")}
          className={cn(
            "grid size-6 shrink-0 place-items-center rounded-md text-muted-foreground transition hover:bg-sidebar-accent hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring outline-none",
            className,
          )}
        >
          <HugeiconsIcon icon={ArrowLeftRightIcon} size={14} strokeWidth={2} />
        </button>
      </DropdownMenuTrigger>
      {/* macOS menüsü gibi: yarı saydam bulanık zemin, geniş köşe, uygulama simgesi karosu + ad + tek satır açıklama. */}
      <DropdownMenuContent
        align="start"
        sideOffset={8}
        className="w-80 rounded-2xl border-0 bg-popover/80 p-1.5 shadow-xl ring-1 ring-foreground/10 backdrop-blur-2xl backdrop-saturate-150"
      >
        <DropdownMenuLabel
          lang={locale}
          className="px-2.5 pb-1 pt-1.5 text-[0.6875rem] font-semibold uppercase tracking-[0.08em] text-muted-foreground"
        >
          {t("app.switcher")}
        </DropdownMenuLabel>
        {apps.map((item) => {
          const locked = item.id === "cbot" && !cbotAllowed
          const active = item.id === app
          return (
            <DropdownMenuItem
              key={item.id}
              onSelect={() => pick(item)}
              aria-disabled={locked || undefined}
              aria-current={active ? "true" : undefined}
              // Seçili uygulama açıkça ayrışır: marka renginde zemin ve halka, kalın ad, onay işareti.
              className={cn("gap-3 rounded-xl px-2.5 py-2", active && "bg-brand/10 ring-1 ring-brand/30 focus:bg-brand/15")}
            >
              <span className={cn("grid size-9 shrink-0 place-items-center rounded-[0.625rem] bg-background shadow-sm ring-1 ring-border/60", active && "ring-brand/40")}>
                {/* Her simge KENDİ uygulamasının temasını taşır (CBOT'ta tema değişince Trade'inki oynamaz). */}
                <TyroLogo
                  size={22}
                  className="size-[1.375rem]"
                  style={logoTonesFor(appPalettes[item.id], theme === "dark")}
                  aria-hidden="true"
                />
              </span>
              <span className={cn("grid min-w-0 flex-1 gap-0.5 leading-tight", locked && "text-muted-foreground")}>
                {(() => {
                  const Wordmark = WORDMARK[item.id]
                  // Renkler simgeyle aynı: uygulamanın KENDİ paleti (bulunulan uygulamanınki değil).
                  return (
                    <span
                      className={cn("flex h-[0.9375rem] items-center", locked && "opacity-60")}
                      style={logoTonesFor(appPalettes[item.id], theme === "dark")}
                    >
                      <Wordmark className="!h-[0.8125rem] !w-auto" />
                      <span className="sr-only">{t(item.labelKey)}</span>
                    </span>
                  )
                })()}
                <span className="text-pretty text-xs text-muted-foreground">{t(item.hintKey)}</span>
              </span>
              {locked && <HugeiconsIcon icon={LockKeyIcon} size={15} className="text-muted-foreground" />}
              {active && <HugeiconsIcon icon={Tick02Icon} size={18} strokeWidth={2.75} className="shrink-0 text-brand" />}
            </DropdownMenuItem>
          )
        })}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
