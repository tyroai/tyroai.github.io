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
import { TyroAppSwitcher } from "@/tyro-brand/TyroAppSwitcher.jsx"
import { NavMain } from "./NavMain"
import { NavApps } from "./NavApps"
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

// The sidebar is three groups, no more: the platform surfaces, the work
// itself, and the external systems. Seven items in one flat "Workspace" list
// gave no clue that Vessel Ops and Data Management are the same job while
// Chat is a different one.

// 3 — Business: the Dataverse-driven external app list, rendered by NavApps.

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

// Marka adına basınca açılan sayfa: her uygulamanın kendi anasayfası.
const HOME_ID = { trade: "dashboard", cbot: "cbot-dashboard", nonagro: "nonagro-fixed-costs" }

export function AppSidebar({ activeId, onSelectActiveId, onNewChat, app = "trade", ...props }) {
  const { t } = useLocale()
  const { isMobile, setOpenMobile } = useSidebar()
  const access = useAccess()

  /* Yetkisiz sayfa menüden ÇIKARILIR, kilitli gösterilmez: söz konusu olan
     kullanıcının işi ve hiç açamayacağı üç satırı her gün görmek keşif
     değil gürültü. Kapının kapalı olduğunu öğrenmesi gereken kullanıcı
     (yer imi, paylaşılan bağlantı) onu rotada öğreniyor: RequirePermission
     sessizce yönlendirmiyor, açıklayan bir sayfa gösteriyor.
     (Asistanlarda kilit diye bir şey YOK — 2026-08-29'da kaldırıldı;
     katalogda görünen her asistanı uygulamaya girebilen herkes açar.) */
  const visibleOperations = navOperations.filter((item) => canOpenRoute(access, item.id))
  // tyroEnergy'nun satırları da aynı süzgeçten geçer; boş kalan grup çizilmez.
  const nonagroGroups = NONAGRO_NAV_GROUPS.map((g) => ({
    ...g,
    items: g.items.filter((item) => canOpenRoute(access, item.permissionId ?? item.id)),
  })).filter((g) => g.items.length > 0)

  const handleSelect = (item) => {
    // Dış bağlantı desteği: yeni sekmede açar ve router'a hiç girmez.
    // `onSelectActiveId` BİLEREK çağrılmaz, böylece ekmek kırıntısı ve sol
    // marka şeridi kullanıcının bulunduğu sayfada kalır (SPA içinde bir yere
    // gitmediniz). Bugün bu daldan geçen bir öğe YOK — M365 Copilot
    // 2026-08-21'de kaldırıldı; İş Uygulamaları listesi kendi açma mantığını
    // NavApps'te taşıyor. Kod duruyor çünkü yeni bir dış bağlantı eklemek
    // yalnızca listeye bir satır yazmak olsun.
    if (item.isExternal && item.href) {
      window.open(item.href, "_blank", "noopener,noreferrer")
      if (isMobile) setOpenMobile(false)
      return
    }
    if (item.ready) {
      onSelectActiveId?.(item.id)
      if (item.showConstructionToast) showComingSoon(t(item.labelKey), t)
      // On mobile the sidebar is a sheet — dismiss it after a nav selection
      // so the destination page is fully visible. Material spec + iOS HIG
      // both prescribe this. The setOpenMobile is a no-op on desktop.
      if (isMobile) setOpenMobile(false)
      return
    }
    showComingSoon(t(item.labelKey), t)
    if (isMobile) setOpenMobile(false)
  }

  const unreadChangelog = useUnreadChangelog()

  /* ⚠️ AYARLAR 2026-09-10'da KALDIRILDI (istek üzerine): üç sekmesi de
     kişinin kendi tarayıcısındaki tercihiydi ve Profilim'e taşındı.
     `nav.settings` metni ve `Settings01Icon` dört dilde YERİNDE — geri
     istenirse footer şeridine bir satır yazmak yeter. */
  /* ⚠️ GÜVENLİK 2026-09-10'da KULLANICI MENÜSÜNE TAŞINDI (istek üzerine),
     Yardım'ın ÜSTÜNE. Sayacı yok; yalnız yöneticinin ara sıra açtığı bir
     denetim ekranı, menüde durması yeterli. */
  // Yenilikler kullanıcı menüsünde (tyro'nun düzeni): sayı avatarın rozetinde, satırı
  // menüde. Kart bileşenleri (`SidebarWhatsNew`, `changelog/card/*`) duruyor ama çizilmiyor.

  return (
    <Sidebar variant="inset" collapsible="icon" {...props}>
      <SidebarHeader>
        {/* Marka adı solda, uygulama geçişi satırın en sağında; daralınca alt alta. */}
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
            {/* Yazı işaretten bir tık küçük; adı yazı taşır. Kesme yalnız yatayda: "y"nin kuyruğu
                kutunun altına taşıyor. */}
            {/* Demo: yazı logosu küreyi zaten taşıyor; ayrı küre yalnız daraltılmış kenar çubuğunda. */}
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
          {/* Demo: ortak tyro uygulama menüsü (tyro ↔ forecast ↔ stock ↔ … ↔ trade) */}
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
            {/* Grup, tek bir öğesi kaldığında bile çizilir ama HİÇ öğesi
                kalmadığında çizilmez: NavMain başlığı öğelerden bağımsız
                basıyor, koşul olmasa yetkisiz kullanıcı boş bir "OPERASYON"
                başlığı görürdü. */}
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
        {/* Ayraç: liste ile alttaki avatar satırı arasında; daraltılmış kipte çizilmez. */}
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
