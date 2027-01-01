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

// M365 Copilot bağlantısı bu menüde değil, aramada (`spotlight/spotlightCatalog.js`).
// `handleSelect` hem `showConstructionToast` hem de harici (`isExternal` + `href`,
// routera girmeden yeni sekme) girdileri karşılıyor.
//
// ⚠️ SIRA: Anasayfa · Self Servis · Keşfet · Takvim · To-Do · Chat — komut paleti ve
// header araması aynı sırayı izler. Çözümler (`/dashboard`) bu menüde değil,
// profil menüsünde (`NavUser`, Profilim'in altı).
/** Bölümün kendi menüsü; bölümün paketinde durur, App yuvaya kaydeder (`section-nav:<bölüm>`). */
function SectionMenu({ section }) {
  const Menu = widgetSlot(`section-nav:${section}`)
  return <Suspense fallback={null}>{Menu && createElement(Menu)}</Suspense>
}

const navMain = [
  // Anasayfa (eski adıyla Akışım) — açılış sayfası ve listenin başı.
  // ⚠️ İkon `Orbit01` (istek: *"çok daha güzel minimal uygun bir ikon"*):
  // sayfanın merkezi küre ve bu glif ona bakıyor; komşu üç ikonla aynı görsel
  // ağırlıkta. Güneş-ay elendi (tema düğmesinin dili, "görünüm ayarı" diye
  // okunurdu), gün doğumu 20px'te ince ve alta yaslı kaldı. Arama ve komut
  // paleti AYNI glifi taşıyor — üç yüzey ayrışmasın.
  {
    id: "myspace",
    labelKey: "nav.myspace",
    icon: DashboardSquare01Icon,
    // Üzerine gelince kutucuklar sırayla yerine oturur (hugeicons-animated).
    animatedIcon: AnimatedDashboardIcon,
    ready: true,
  },
  // Self Servis: izin, masraf ve iş avansı kayıtları (ERP) — Anasayfa'nın hemen altında.
  { id: "selfservice", labelKey: "nav.selfService", icon: UserAccountIcon, ready: true },
  // Onaylarım: ERP iş akışında kişiye düşen onaylar, bekleyen sayısı rozette; kitle `lib/approvalsPolicy`.
  { id: "approvals", labelKey: "nav.approvals", icon: DocumentValidationIcon, ready: true },
  // Ticket: Ticket talepleri, salt okunur; yalnız Ticket kitlesinde çizilir (`visibleNav`).
  { id: "tibot", labelKey: "nav.tibot", icon: Ticket01Icon, ready: true },
  // Keşfet — Chat'ten ÖNCE (istek üzerine, 2026-09-20: önce "Chat'in altına",
  // aynı gün "Chat'ten önce gelsin"). Sıra bir niyet ifadesi: uygulamaya giren
  // kişi önce şirkette ne olduğunu görüyor, sonra bir iş için asistana gidiyor.
  //
  // `badge: "feed"` GENEL bir kapı: rozet kaynağını NavMain seçiyor, satır
  // yalnız "benim bir rozetim var" diyor. Öncesinde koşul `item.id === "chat"`
  // diye SABİT kodluydu ve ikinci bir rozet için ikinci bir sabit dal
  // gerekirdi.
  //
  // ⚠️ Kapalıyken satır HİÇ çizilmez — politika dosyasının "tek satır" sözü.
  // Kapısı çizimde (`visibleNav`): şalter + kitle, kişiye göre.
  { id: "feed", labelKey: "nav.feed", icon: AiArtIcon, ready: true, badge: "feed" },
  // Bul — kişiler, ofisler, dosyalar; Keşfet'le aynı kitle (önce onun sekmesiydi).
  { id: "find", labelKey: "nav.find", icon: ContactBookIcon, ready: true },
  // Planlama — haftanın yükü ve günün işleri; kapalıyken satır çizilmez (`visibleNav`).
  { id: "plan", labelKey: "nav.plan", icon: TaskDaily01Icon, ready: true },
  // To-Do (istek, 2026-09-30: *"sidebar'da To-Do ismiyle, İngilizce-Türkçe
  // aynı"*). Anasayfa'nın "Bugünün odağı" bu sayfanın BUGÜN görünümü.
  { id: "todo", labelKey: "nav.todo", icon: TaskDone01Icon, ready: true },
]
// Sohbet menüde satır değil: üstteki "Yeni sohbet / Sohbete devam et" düğmesi aynı yere götürür
// (ürün sahibi: tekrarlı). Sayfa, ⌘K ve bağlantılar yerinde.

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
  // Ayrı uygulama gibi duran bölüm (tyroProject, tyroTicket): menü, logo ve logonun hedefi bölümünki olur.
  const section = sectionOf(location.pathname)
  useEffect(() => {
    if (!section) rememberReturn(location.pathname + location.search)
  }, [section, location.pathname, location.search])

  // Telefonda çekmece, sayfa değişince kapanır — menüden (profil menüsü, Yenilikler satırı…)
  // gelen her geçiş için tek kural; aksi hâlde sayfa arkada açılıyor, çekmece önde kalıyordu.
  useEffect(() => {
    if (isMobile) setOpenMobile(false)
  }, [location.pathname, location.search, isMobile, setOpenMobile])
  // Güvenlik satırının kapısı. KATI `=== true`: çözülmemiş üyelik cevabı
  // yönetici sayılmaz (fail-closed).

  // Keşfet ve Akışım kitlesi daraltılmış iki sayfa (`lib/pageAccess.js`).
  // Kapalıyken satır HİÇ çizilmez: açılamayan bir sayfaya giden satır yalan
  // söylerdi. Rota da AYNI kararla yönlendiriyor, yani ikisi ayrışamaz.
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
    // External items (e.g. Copilot) live outside TYRO — open in a new tab
    // and bypass the router entirely. Intentionally we do NOT call
    // onSelectActiveId, so the breadcrumb + left brand stripe stay on the
    // page the user was on (you didn't navigate inside the SPA).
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

  // ⚠️ YENİLİKLER ARTIK KULLANICI MENÜSÜNDE, YARDIM'IN ALTINDA (2026-09-29,
  // istek: *"yenilik mini kartını profil menüsü içine al; yenilik sayısı
  // varsa profil avatarının üstünde göster"*). 2026-09-10'dan beri sidebar'ın
  // dibinde bir KARTTI (`SidebarWhatsNew`) ve gerekçesi "sayaç, görmek için
  // menü açmak gereken yerde işe yaramaz" idi; o itirazı artık avatarın
  // rozeti karşılıyor — sayı avatarda, hangi satırda olduğu menüde. Kart
  // bileşenleri (`SidebarWhatsNew`, `changelog/card/*`) DURUYOR ama
  // çizilmiyor: geri almak buraya tek satır + Tercihler'deki seçici.
  // ⚠️ **İKİNCİL ŞERİT BOŞALDI — BİLEŞENİ DE ÇİZİLMİYOR.** İçindeki tek
  // satır Ayarlar'dı ve Ayarlar sayfası kalmadı (her şey Profilim'de, bkz.
  // `ProfilePage`); Profil'e kullanıcı kartından ve aramadan gidiliyor.
  // tyroTrade'in sidebar'ında da bu şerit yok. Liste ve `NavSecondary`
  // git geçmişinde; yeni bir ikincil satır gerekirse ikisi birlikte döner.
  // ⚠️ Bu şeritte bir zamanlar GÜVENLİK de vardı (2026-09-11'de avatar
  // menüsüne taşındı) ve YENİLİKLER de (altta KART oldu — `SidebarWhatsNew`;
  // daraltılmış kipte kart sığmadığı için orada satırın eşi bir düğme çıkar,
  // onu da o bileşen kendisi kuruyor).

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
          {/* Yazı işaretten bir tık küçük; adı yazı taşır. Kesme yalnız yatayda: "y"nin kuyruğu
              kutunun altına taşıyor. */}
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
            {/* Sayfaların altında yalnız favoriler: uygulama kataloğu (AI · İş) kenar çubuğunda
                yok, isteyen uygulamayı favorilerine ekler. */}
            <NavFavorites onOpenChat={onOpenChatWithAgent} />
          </>
        )}
        {/* ⚠️ **DİP BLOK KAYDIRMADA YERİNDE KALIR** (`sticky bottom-0`) ve
            bugün yalnız bir AYRAÇ taşıyor. Yenilikler kartı buradaydı
            (2026-09-10 → 2026-09-29) ve blok onun için yapışkandı: AI listesi
            "Daha fazla göster" ile açılınca kart kayıp görünmez oluyordu.
            Kart kullanıcı menüsüne taşındı; ayraç liste ile avatar satırını
            ayırıyor ve yapışkanlık onu da dipte tutuyor.

            `mt-auto` KALIYOR ve ikisi çelişmiyor: içerik kısayken `mt-auto`
            bloğu dibe iter, uzunken `sticky` onu dipte tutar.

            ⚠️ ZEMİN ŞART: yapışkan blok saydam kalsaydı altından kayan menü
            satırları ayracın içinden geçerdi. `bg-sidebar` kabın kendi zemini.
            `z-10` de şart — aynı yığın bağlamında sonra gelen kardeşler yoksa
            üste biner. */}
        <div className="sticky bottom-0 z-10 mt-auto bg-sidebar">
          {/* Ayraç: liste ile alttaki avatar satırı arasında; daraltılmış
              kipte çizilmez. Dikey boşluk 6px (my-0.5): sidebar'ın son
              pikselleri bir kaydırma şeridine dönüşmesin diye dar tutuldu.
              Telif metni `appMeta.js`te YERİNDE; bileşen git geçmişinde. */}
          <div
            aria-hidden="true"
            className="mx-3 my-0.5 h-px bg-gradient-to-r from-transparent via-sidebar-border to-transparent group-data-[collapsible=icon]:hidden"
          />
        </div>
      </SidebarContent>
      <SidebarFooter>
        {/* Yenilik sayısı avatarın rozetinde ve menünün Yenilikler satırında
            (2026-09-29 — kart sidebar'dan menüye taşındı). */}
        <NavUser unreadChangelog={unreadChangelog} />
      </SidebarFooter>
    </Sidebar>
  )
}
