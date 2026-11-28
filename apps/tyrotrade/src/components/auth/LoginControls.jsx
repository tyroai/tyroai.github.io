import { NavLink, useLocation } from "react-router-dom"
import { HugeiconsIcon } from "@hugeicons/react"
import Building03Icon from "@hugeicons/core-free-icons/Building03Icon"
import UserGroupIcon from "@hugeicons/core-free-icons/UserGroupIcon"
import Globe02Icon from "@hugeicons/core-free-icons/Globe02Icon"
import ArrowDown01Icon from "@hugeicons/core-free-icons/ArrowDown01Icon"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { useLocale } from "@/hooks/useLocale"
import { ABOUT_PATH, TEAM_PATH, publicPagePath } from "@/lib/publicPages"
import { LOCALES } from "@/providers/LocaleProvider"
import { cn } from "@/lib/utils"

// Giriş ve tanıtım sayfalarının başlığındaki her denetimin ortak yüzü: çerçevesiz, aynı üstüne
// gelme zemini ve klavye halkası. Bu sayfalar hep açık temada (`isLightOnlyPage`). Hedef telefonda
// 36, geniş ekranda 40 px: iki bağlantı + dil menüsü dar telefonda ancak böyle sığıyor.
const TONE =
  "rounded-full text-[#1a1a1a]/70 transition hover:bg-black/[0.04] hover:text-[#1a1a1a] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40"

/**
 * Dil: ŞU ANKİ dili gösterir (🌐 TR ▾), açılınca dört dil KENDİ adıyla. Bayrak yok: dil ülke değil.
 */
export function LoginLanguageMenu() {
  const { locale, setLocale, t } = useLocale()
  const label = t("header.language")
  const code = locale.toUpperCase()
  return (
    <DropdownMenu>
      <Tooltip>
        <TooltipTrigger asChild>
          <DropdownMenuTrigger asChild>
            <button
              type="button"
              aria-label={`${label}: ${code}`}
              className={cn(
                "inline-flex h-9 items-center gap-1.5 px-2 text-[0.75rem] font-semibold tracking-[0.12em] sm:h-10 sm:px-2.5",
                TONE,
              )}
            >
              <HugeiconsIcon icon={Globe02Icon} className="size-4" strokeWidth={1.7} />
              {code}
              <HugeiconsIcon
                icon={ArrowDown01Icon}
                className="-ml-0.5 hidden size-3.5 opacity-60 sm:block"
                strokeWidth={2}
              />
            </button>
          </DropdownMenuTrigger>
        </TooltipTrigger>
        <TooltipContent>{label}</TooltipContent>
      </Tooltip>
      <DropdownMenuContent align="end" sideOffset={6} className="w-48 p-1.5">
        <DropdownMenuRadioGroup value={locale} onValueChange={setLocale}>
          {LOCALES.map((id) => (
            <DropdownMenuRadioItem key={id} value={id} className="min-h-9 gap-3 text-[0.8125rem]">
              <span lang={id} className="flex-1">
                {t(`locale.${id}`)}
              </span>
              <span
                aria-hidden="true"
                className="text-[0.6875rem] font-semibold tracking-[0.12em] text-muted-foreground"
              >
                {id.toUpperCase()}
              </span>
            </DropdownMenuRadioItem>
          ))}
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

const NAV = [
  { to: ABOUT_PATH, icon: Building03Icon, label: "about.nav" },
  { to: TEAM_PATH, icon: UserGroupIcon, label: "team.nav" },
]

/**
 * Gidilecek yerler: Hakkımızda · Ekibimiz (`showTeam={false}`: yalnız Hakkımızda — giriş ekranında
 * Ekibimiz doğrudan görünmez, Hakkımızda'daki karttan açılır). Ayar değil SAYFA — o yüzden kümenin başında ve geniş
 * ekranda METİNLİ. 768 px altında iki ad birden sığmıyor (Türkçesi uzun): yalnız ikon, adı
 * `aria-label`da ve ipucunda. Bulunulan sayfa `aria-current` ile işaretli ve zemini dolu.
 */
export function LoginNavLinks({ showTeam = true }) {
  const { t } = useLocale()
  // Etkin sayfa elle: ipucunun `asChild`i (Radix Slot) NavLink'in fonksiyon `className`ini
  // birleştiremiyor, sınıflar düşüyordu. `aria-current`ı NavLink yazar.
  const { pathname } = useLocation()
  const items = showTeam ? NAV : NAV.filter((item) => item.to !== TEAM_PATH)
  return items.map(({ to, icon, label }) => (
    <Tooltip key={to}>
      <TooltipTrigger asChild>
        <NavLink
          to={to}
          aria-label={t(label)}
          className={cn(
            "inline-flex h-9 items-center gap-1.5 px-2 text-[0.8125rem] font-medium sm:h-10 md:px-3",
            TONE,
            publicPagePath(pathname) === to && "bg-black/[0.05] text-[#1a1a1a]",
          )}
        >
          {/* 13 px yazının yanında 16 px ikon, ikisi aynı eksende ortalı (shadcn · Primer · Linear). */}
          <HugeiconsIcon icon={icon} className="size-4 shrink-0" strokeWidth={1.7} />
          <span className="hidden md:inline">{t(label)}</span>
        </NavLink>
      </TooltipTrigger>
      <TooltipContent className="md:hidden">{t(label)}</TooltipContent>
    </Tooltip>
  ))
}

/** Gezinme ile ayarları ayıran ince çizgi. */
export function HeaderDivider() {
  return <span aria-hidden="true" className="mx-0.5 h-5 w-px shrink-0 bg-black/10 sm:mx-2" />
}
