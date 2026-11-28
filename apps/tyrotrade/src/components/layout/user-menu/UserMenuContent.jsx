import { Suspense, lazy } from "react"
import { useNavigate } from "react-router-dom"
import { HugeiconsIcon } from "@hugeicons/react"
import ArrowRight01Icon from "@hugeicons/core-free-icons/ArrowRight01Icon"
import HelpCircleIcon from "@hugeicons/core-free-icons/HelpCircleIcon"
import Logout01Icon from "@hugeicons/core-free-icons/Logout01Icon"
import PaintBoardIcon from "@hugeicons/core-free-icons/PaintBoardIcon"
import SecurityCheckIcon from "@hugeicons/core-free-icons/SecurityCheckIcon"
import DatabaseIcon from "@hugeicons/core-free-icons/DatabaseIcon"
import TranslateIcon from "@hugeicons/core-free-icons/TranslateIcon"
import UserCircleIcon from "@hugeicons/core-free-icons/UserCircleIcon"
import { TyroLogo } from "@/components/brand/TyroLogo"
import { UserAvatar } from "@/components/common/UserAvatar"
import {
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
} from "@/components/ui/dropdown-menu"
import { useLocale } from "@/hooks/useLocale"
import { useMediaQuery } from "@/hooks/useMediaQuery"
import { usePalette } from "@/hooks/usePalette"
import { usePwaInstall } from "@/hooks/usePwaInstall"
import { startInstall } from "@/lib/pwaInstall"
import { cn } from "@/lib/utils"
import { LOCALES } from "@/providers/LocaleProvider"
import { PaletteOptions, PaletteSwatch } from "../PaletteOptions"
import { BADGE, ITEM } from "./menuStyles"
import { MenuSub } from "./MenuSub"
import { ThemeSegment } from "./ThemeSegment"
import { loadWhatsNewRow } from "./whatsNewRow"

// Parça inemezse satır yine çizilir (kürenin yerinde sade yuva): menüde kaybolan satır
// "Yenilikler nereye gitti?" sorusunu doğururdu.
const WhatsNewMenuRow = lazy(() =>
  loadWhatsNewRow().catch(() => ({ default: WhatsNewRowFallback })),
)

function WhatsNewRowFallback({ unread = 0 }) {
  const { t } = useLocale()
  const navigate = useNavigate()
  return (
    <DropdownMenuItem className={ITEM} onClick={() => navigate("/whats-new")}>
      <span aria-hidden="true" className="-my-1 block size-9 shrink-0 rounded-full bg-brand/10" />
      <span className="flex-1">{t("whatsNew.title")}</span>
      {unread > 0 && (
        <span className={cn(BADGE, "bg-badge !text-badge-foreground")}>
          {unread > 9 ? "9+" : unread}
        </span>
      )}
    </DropdownMenuItem>
  )
}

/**
 * "tyroTrade'i yükle": Yenilikler satırının dilinde — solda uygulama logosu, altında tek satır
 * fayda. Tarayıcının kurulum penceresi; iPhone/iPad Safari'de iki adımlı tarif. Yalnız
 * kurulabilirken çizilir (çağıran sorar).
 */
function InstallRow({ ios }) {
  const { t } = useLocale()
  const touch = useMediaQuery("(pointer: coarse)")
  return (
    // Logo Yenilikler küresiyle aynı kolonda: yazılar alt alta hizalı başlar.
    <DropdownMenuItem textValue={t("pwa.menu.install")} onClick={startInstall} className="gap-1">
      {/* Boy sınıfı şart: menü öğesi sınıfsız her svg'yi 14 px'e indirir. */}
      <span aria-hidden="true" className="-my-1 -ms-2 -me-1 grid size-9 shrink-0 place-items-center">
        <TyroLogo size={28} className="size-7" />
      </span>
      <span className="flex min-w-0 flex-1 flex-col">
        <span>{t("pwa.menu.install")}</span>
        <span className="text-[0.6875rem] leading-snug text-muted-foreground">
          {t(ios || touch ? "pwa.menu.subPhone" : "pwa.menu.subDesktop")}
        </span>
      </span>
    </DropdownMenuItem>
  )
}

/**
 * Kullanıcı menüsü — tyro'nun düzeni: başlık [avatar · ad (+ Yönetici) · e-posta] ·
 * [Profil, Güvenlik, Yardım] · [Tema, Renk paleti, Dil] · [Yenilikler, tyroTrade'i yükle] · [Çıkış].
 * Tema, palet ve dil header'dan buraya taşındı (tek yer); Yenilikler kenar çubuğundaki karttan.
 * "Yükle" yalnız kurulabilirken (tarayıcı istedi ya da iPhone/iPad Safari) ve uygulama kurulu
 * değilken görünür. Palet ve Dil masaüstünde yana açılan alt menü; telefonda (`onPaletteSheet`,
 * `onLanguageSheet` verilince) alttan çekmece: yana açılan liste dar ekrandan taşıyordu.
 */
export function UserMenuContent({
  me,
  isAdmin,
  showSecurity,
  showDefinitions,
  showWhatsNew,
  unreadChangelog,
  navigate,
  onSignOut,
  side,
  onPaletteSheet,
  onLanguageSheet,
}) {
  const { t, locale, setLocale } = useLocale()
  const { palette, palettes } = usePalette()
  const current = palettes.find((p) => p.id === palette)
  const pwa = usePwaInstall()
  const showInstall = pwa.canPrompt || pwa.ios
  const languageRow = (
    <>
      <HugeiconsIcon icon={TranslateIcon} strokeWidth={1.8} />
      <span className="flex-1">{t("header.language")}</span>
      <span className="text-[0.6875rem] font-medium uppercase text-muted-foreground">{locale}</span>
    </>
  )
  const paletteRow = (
    <>
      <HugeiconsIcon icon={PaintBoardIcon} strokeWidth={1.8} />
      <span className="flex-1">{t("palette.title")}</span>
      {current && <PaletteSwatch colors={current.swatch} solid={current.group === "solid"} />}
    </>
  )

  return (
    <DropdownMenuContent
      side={side}
      align="end"
      className="w-[15.5rem]"
    >
      <DropdownMenuLabel className="p-0 font-normal">
        <div className="flex items-center gap-2.5 p-2">
          {/* Ad hemen yanında: avatar süs (menünün çocuğu olarak "img" rolü taşımasın). */}
          <div aria-hidden="true" className="size-[2.125rem] shrink-0">
            <UserAvatar photoUrl={me.photoUrl} label={me.fullName} />
          </div>
          <div className="grid min-w-0 flex-1 gap-0.5">
            <div className="flex min-w-0 items-center gap-1.5">
              <span className="truncate text-[0.8125rem] font-medium leading-tight text-foreground">
                {me.fullName}
              </span>
              {isAdmin && (
                <span className="h-[1.0625rem] min-w-0 shrink truncate rounded-[4px] border-[0.5px] border-border bg-foreground/[0.04] px-[5px] text-[0.6875rem] font-medium leading-4 text-muted-foreground">
                  {t("user.roleAdmin")}
                </span>
              )}
            </div>
            <span className="truncate text-xs text-muted-foreground">{me.email}</span>
          </div>
        </div>
      </DropdownMenuLabel>
      <DropdownMenuSeparator />

      <DropdownMenuGroup>
        <DropdownMenuItem className={ITEM} onClick={() => navigate("/profile")}>
          <HugeiconsIcon icon={UserCircleIcon} strokeWidth={1.8} />
          {t("user.profile")}
        </DropdownMenuItem>
        {showSecurity && (
          <DropdownMenuItem className={ITEM} onClick={() => navigate("/security")}>
            <HugeiconsIcon icon={SecurityCheckIcon} strokeWidth={1.8} />
            {t("nav.security")}
          </DropdownMenuItem>
        )}
        {showDefinitions && (
          <DropdownMenuItem className={ITEM} onClick={() => navigate("/definitions")}>
            <HugeiconsIcon icon={DatabaseIcon} strokeWidth={1.8} />
            {t("nav.definitions")}
          </DropdownMenuItem>
        )}
        <DropdownMenuItem className={ITEM} onClick={() => navigate("/help")}>
          <HugeiconsIcon icon={HelpCircleIcon} strokeWidth={1.8} />
          {t("nav.help")}
        </DropdownMenuItem>
      </DropdownMenuGroup>
      <DropdownMenuSeparator />

      <ThemeSegment />
      {onPaletteSheet ? (
        // Telefonda Tema alttan çekmecede (`PaletteSheet`, NavUser'da): menü kapanır, çekmece açılır.
        <DropdownMenuItem className={ITEM} onSelect={onPaletteSheet}>
          {paletteRow}
          <HugeiconsIcon icon={ArrowRight01Icon} strokeWidth={1.8} className="rtl:rotate-180" />
        </DropdownMenuItem>
      ) : (
        <MenuSub
          contentClassName="max-h-[min(70dvh,26rem)] w-56 overflow-y-auto"
          trigger={paletteRow}
        >
          <PaletteOptions />
        </MenuSub>
      )}
      {onLanguageSheet ? (
        // Telefonda Dil de alttan çekmecede (`LanguageSheet`), Tema'yla aynı kalıp.
        <DropdownMenuItem className={ITEM} onSelect={onLanguageSheet}>
          {languageRow}
          <HugeiconsIcon icon={ArrowRight01Icon} strokeWidth={1.8} className="rtl:rotate-180" />
        </DropdownMenuItem>
      ) : (
        <MenuSub contentClassName="w-44" trigger={languageRow}>
          <DropdownMenuRadioGroup value={locale} onValueChange={setLocale}>
            {LOCALES.map((code) => (
              <DropdownMenuRadioItem key={code} value={code} className="pointer-coarse:min-h-11">
                {t(`locale.${code}`)}
              </DropdownMenuRadioItem>
            ))}
          </DropdownMenuRadioGroup>
        </MenuSub>
      )}

      {(showWhatsNew || showInstall) && <DropdownMenuSeparator />}
      {showWhatsNew && (
        <Suspense fallback={<WhatsNewRowFallback unread={unreadChangelog} />}>
          <WhatsNewMenuRow unread={unreadChangelog} />
        </Suspense>
      )}
      {showInstall && <InstallRow ios={pwa.ios} />}
      <DropdownMenuSeparator />

      {/* Çıkış yıkıcı değil: öteki satırlar gibi nötr. */}
      <DropdownMenuItem className={ITEM} onClick={onSignOut}>
        <HugeiconsIcon icon={Logout01Icon} strokeWidth={1.8} />
        {t("user.signout")}
      </DropdownMenuItem>
    </DropdownMenuContent>
  )
}
