import { Suspense, lazy, useState } from "react"
import { useNavigate } from "react-router-dom"
import { HugeiconsIcon } from "@hugeicons/react"
import UnfoldMoreIcon from "@hugeicons/core-free-icons/UnfoldMoreIcon"
import { UserAvatar } from "@/components/common/UserAvatar"
import { DropdownMenu, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import {
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  useSidebar,
} from "@/components/ui/sidebar"
import { canOpenRoute } from "@/access"
import { useAccess } from "@/hooks/useAccess"
import { useLocale } from "@/hooks/useLocale"
import { useMe } from "@/hooks/useMe"
import { useMyProfileDetails } from "@/hooks/useMyProfileDetails"
import { useSignOut } from "@/hooks/useSignOut"
import { UserButtonText } from "./user-menu/UserButtonText"
import { UserMenuContent } from "./user-menu/UserMenuContent"
import { loadWhatsNewRow } from "./user-menu/whatsNewRow"

// Çekmeceler yalnız telefonda ve ilk dokunuşta gerekir: ilk açılışın betiğine girmesinler.
const PaletteSheet = lazy(() =>
  import("./user-menu/PaletteSheet").then((m) => ({ default: m.PaletteSheet })),
)
const LanguageSheet = lazy(() =>
  import("./user-menu/LanguageSheet").then((m) => ({ default: m.LanguageSheet })),
)

/**
 * Kenar çubuğunun altındaki kullanıcı düğmesi — tyro'nun düzeni: avatar (üstünde okunmamış
 * yenilik rozeti) · ad · ünvan (yoksa e-posta) · aç/kapa oku; menüsü `UserMenuContent`.
 * Yenilik sayısı avatarda, hangi satırda olduğu menüde. Kenar çubuğu daralınca yalnız avatar
 * kalır ve rozet orada görünür.
 *
 * Çıkış mantığı paylaşılıyor (`useSignOut`): `markSignedOut`ın yönlendirmeden önce çağrılması
 * kuralı tek yerde dursun.
 *
 * @param unreadChangelog okunmamış yenilik sayısı (`Sidebar` sayar, tek sayaç).
 */
export function NavUser({ unreadChangelog = 0 }) {
  const { isMobile, setOpenMobile } = useSidebar()
  const { t } = useLocale()
  const me = useMe()
  const { details } = useMyProfileDetails()
  const access = useAccess()
  const showWhatsNew = canOpenRoute(access, "whats-new")
  const badge = showWhatsNew ? unreadChangelog : 0
  const navigateTo = useNavigate()
  // Telefonda çekmece de kapanır.
  const navigate = (to) => {
    navigateTo(to)
    if (isMobile) setOpenMobile(false)
  }
  const handleSignOut = useSignOut()
  const prefetch = () => void loadWhatsNewRow().catch(() => {})
  // İpucu menü açıkken susar (ikisi aynı köşeden açılır).
  const [menuOpen, setMenuOpen] = useState(false)
  // Telefonda Tema ve Dil çekmecede: menü kapanırken açılır (menünün odağı geri verişi bitsin).
  // `…Seen`: bir kez açılan çekmece takılı kalır (kapanış animasyonu oynasın, yeniden inmesin).
  const [paletteSheet, setPaletteSheet] = useState(false)
  const [languageSheet, setLanguageSheet] = useState(false)
  const [paletteSeen, setPaletteSeen] = useState(false)
  const [languageSeen, setLanguageSeen] = useState(false)
  const openPalette = () => {
    setPaletteSeen(true)
    setPaletteSheet(true)
  }
  const openLanguage = () => {
    setLanguageSeen(true)
    setLanguageSheet(true)
  }

  return (
    <SidebarMenu>
      <SidebarMenuItem>
        <DropdownMenu open={menuOpen} onOpenChange={setMenuOpen}>
          <DropdownMenuTrigger asChild>
            <SidebarMenuButton
              size="lg"
              onPointerEnter={prefetch}
              onFocus={prefetch}
              className="data-[state=open]:bg-sidebar-accent data-[state=open]:text-sidebar-accent-foreground group-data-[collapsible=icon]:!size-8 group-data-[collapsible=icon]:!p-0 group-data-[collapsible=icon]:justify-center"
            >
              <div className="relative -ms-1 size-8 shrink-0 group-data-[collapsible=icon]:ms-0 group-data-[collapsible=icon]:size-6">
                <UserAvatar photoUrl={me.photoUrl} label={me.fullName} />
                {badge > 0 && (
                  <span
                    aria-hidden="true"
                    className="absolute -right-1 -top-1 grid min-w-[1rem] place-items-center rounded-full bg-badge px-0.5 text-[0.5625rem] font-bold leading-4 tabular-nums text-badge-foreground ring-2 ring-sidebar"
                  >
                    {badge > 9 ? "9+" : badge}
                  </span>
                )}
              </div>
              {badge > 0 && <span className="sr-only">{t("user.badge.news", { n: badge })}</span>}
              <UserButtonText
                name={me.fullName}
                subtitle={details?.jobTitle || me.email}
                menuOpen={menuOpen}
              />
              <HugeiconsIcon
                icon={UnfoldMoreIcon}
                strokeWidth={1.8}
                className="ms-auto size-4 shrink-0 text-muted-foreground group-data-[collapsible=icon]:hidden"
              />
            </SidebarMenuButton>
          </DropdownMenuTrigger>
          <UserMenuContent
            me={me}
            isAdmin={access.isAdmin}
            showSecurity={canOpenRoute(access, "security")}
            showDefinitions={canOpenRoute(access, "definitions")}
            showWhatsNew={showWhatsNew}
            unreadChangelog={badge}
            navigate={navigate}
            onSignOut={handleSignOut}
            side={isMobile ? "bottom" : "right"}
            onPaletteSheet={isMobile ? () => requestAnimationFrame(openPalette) : undefined}
            onLanguageSheet={isMobile ? () => requestAnimationFrame(openLanguage) : undefined}
          />
        </DropdownMenu>
        <Suspense fallback={null}>
          {isMobile && paletteSeen && (
            <PaletteSheet open={paletteSheet} onOpenChange={setPaletteSheet} />
          )}
          {isMobile && languageSeen && (
            <LanguageSheet open={languageSheet} onOpenChange={setLanguageSheet} />
          )}
        </Suspense>
      </SidebarMenuItem>
    </SidebarMenu>
  )
}
