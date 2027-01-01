import { useState } from "react"
import { HugeiconsIcon } from "@hugeicons/react"
import Search01Icon from "@hugeicons/core-free-icons/Search01Icon"
import SidebarLeftIcon from "@hugeicons/core-free-icons/SidebarLeftIcon"
import { useSidebar } from "@/components/ui/sidebar"
import { Button } from "@/components/ui/button"
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb"
import { HeaderSearch } from "@/components/common/HeaderSearch"
import { BoardEditToggle } from "./BoardEditToggle"
import { DockToggle } from "./DockToggle"
import { BellPopover } from "@/components/common/bell/BellPopover"
import { LiveTranslateGate } from "@/components/layout/live-translate/LiveTranslateGate"
import { VoiceNoteHost } from "@/components/voicenote/VoiceNoteHost"
import { ControlCenterGate } from "./control/ControlCenterGate"
import { DatasetSwitcher } from "@demo/ui/DatasetSwitcher"
import { HeaderWidgetsGate } from "./headerWidgets/HeaderWidgetsGate"
import { RadioFaceGate } from "./headerWidgets/RadioFaceGate"
import { FocusTimerGate } from "@/features/widgets/focustimer/FocusTimerGate"
import { useHeaderWidgets } from "./headerWidgets/headerStore"
import { useLocale } from "@/hooks/useLocale"
import { useIsMobile } from "@/hooks/use-mobile"

function PremiumSidebarTrigger() {
  const { toggleSidebar } = useSidebar()
  const { t } = useLocale()
  return (
    <Button
      type="button"
      variant="ghost"
      size="icon"
      onClick={toggleSidebar}
      data-tour="nav-trigger"
      aria-label={t("nav.toggleSidebar")}
      className="-ml-1 size-9 shrink-0 rounded-xl [&_svg]:!size-5 text-muted-foreground hover:text-foreground relative pointer-coarse:after:absolute pointer-coarse:after:-inset-1"
    >
      <HugeiconsIcon icon={SidebarLeftIcon} />
    </Button>
  )
}

const PAGE_LABEL_KEY = {
  dashboard: "nav.dashboard",
  chat: "nav.chat",
  feed: "nav.feed",
  find: "nav.find",
  myspace: "nav.myspace",
  todo: "nav.todo",
  plan: "nav.plan",
  selfservice: "nav.selfService",
  selfservicev2: "nav.selfServiceV2",
  tibot: "nav.tibot",
  tyrotibot: "nav.tyroTicket",
  approvals: "nav.approvals",
  widgets: "nav.widgets",
  settings: "nav.settings",
  help: "nav.help",
  profile: "nav.profile",
  // ⚠️ Bu ikisi EKSİKTİ: /security ve /whats-new açıkken başlık "Dashboard"
  // yazıyordu — yani ekranın söylediği yer ile bulunulan yer farklıydı.
  security: "nav.security",
  "whats-new": "nav.whatsNew",
  rm: "nav.rm",
}

export function Header({ activeId = "myspace", onOpenSearch, onToggleDock, dockOpen }) {
  /* Posta, takvim ve dünya saati ÇENTİKTE (genişte sağ kenar rayı, darda header çizgisinin altındaki
     şerit `MobileNotch`), header'da değil. Çentik (kullanıcı menüsünün sayfaları hariç) her durumda ekranda — kenarda panel
     açıkken panelin soluna taşınır (`useNotchEdge`) — yani header panel açılınca değişmez: özel
     günler · TYRO. Saat ve tarih Anasayfa'nın kaşında. Ayrıntı: docs/features/sag-centik.md. */
  const { t } = useLocale()
  const isMobile = useIsMobile()
  const pageLabelKey = PAGE_LABEL_KEY[activeId] ?? "nav.myspace"
  // Sayfa adıyla arama arasındaki boşluk: widget tepsisi buna bakıp sığıyor mu karar verir.
  const [free, setFree] = useState(null)
  // Radyo tepsideyse çalan istasyon zaten orada; değilse (çentikte ya da hiçbir yerde) header
  // tepsideki yüzün aynısını çizer (`RadioFaceGate`).
  const radioInTray = useHeaderWidgets().items.includes("radio")

  return (
    <header
      data-slot="app-header"
      // Düz zemin, bulanık cam DEĞİL: içerik header'ın altından geçmiyor (görünüş aynı), ama
      // içindeki her hareket (radyonun küresi ve çubukları) tam genişlikte bulanıklığı her karede
      // yeniden hesaplatıyordu (docs/performance.md).
      className="group-has-data-[collapsible=icon]/sidebar-wrapper:h-12 flex h-14 pwa:h-11 shrink-0 items-center gap-2 border-b transition-[width,height] ease-linear bg-background"
    >
      {/* Dar ekranda boşluklar daralır: kontroller arasında gap-3 tek başına
          ~84px yer tutuyor ve dosya/posta/takvim düğmeleri geldikten sonra
          360px'te satır taşıyor. Kontrol saklamak yerine aradaki boşluğu
          almak, hiçbir işlevi gizlemeden yeri açıyor. */}
      <div className="flex w-full items-center gap-1.5 px-3 pb-px sm:gap-3 sm:px-4 lg:px-6">
        <PremiumSidebarTrigger />

        <span className="h-5 w-px shrink-0 bg-border/70 rounded-full" aria-hidden="true" />

        <Breadcrumb className="min-w-0">
          {/* Marka yalnız geniş ekranda: tablet dikeyde (kenar çubuğu açık, logo orada) "tyro ›"
              sığmıyor ve başlık iki satıra kırılıyordu. */}
          <BreadcrumbList className="min-w-0 flex-nowrap text-sm">
            <BreadcrumbItem className="hidden lg:flex items-center">
              {/* Düz metin, sayfa adıyla aynı yazı; logo kenar çubuğunda. */}
              <a
                href="#"
                className="font-medium text-foreground transition-opacity hover:opacity-80"
              >
                tyro
              </a>
            </BreadcrumbItem>
            <BreadcrumbSeparator className="hidden lg:block [&>svg]:size-3.5 text-muted-foreground/60" />
            {/* `min-w-0`: uzun sayfa adı (RU "Самообслуживание") kesilsin, arama düğmesine binmesin. */}
            <BreadcrumbItem className="min-w-0">
              <BreadcrumbPage className="truncate font-medium">{t(pageLabelKey)}</BreadcrumbPage>
            </BreadcrumbItem>
          </BreadcrumbList>
        </Breadcrumb>

        {/* Boşluğun kendisi (`flex-1`): eksi kenar boşluğu satırın aralığını geri alır, düzen
            değişmez. */}
        <span ref={setFree} aria-hidden="true" className="-ms-1.5 min-w-0 flex-1 sm:-ms-3" />

        <HeaderSearch onOpen={onOpenSearch} />

        <button
          type="button"
          onClick={onOpenSearch}
          data-tour="search"
          aria-label={t("header.searchAria")}
          className="ml-auto sm:hidden grid shrink-0 place-items-center size-10 rounded-xl text-muted-foreground hover:bg-accent hover:text-foreground transition relative pointer-coarse:after:absolute pointer-coarse:after:-inset-0.5"
        >
          <HugeiconsIcon icon={Search01Icon} className="size-5" />
        </button>

        {/* Widget tepsisi (macOS'un menü çubuğu gibi): aramayla sağdaki düğmeler arasında. */}
        <HeaderWidgetsGate free={free} />
        {/* Odak sayacı çalışırken bitiş uyarısı (her sayfada). */}
        <FocusTimerGate />

        {/* Pano'yu düzenle — yalnız Pano'da; Anasayfa'nınki sayfanın sağ altındaki cam düğme
            (`HomeEditFab`). */}
        {activeId === "widgets" && <BoardEditToggle labelKey="header.editBoard" />}
        {/* Radyo çalarken (sayfa değişse de yayın sürer): tepsinin yüzü — küre, duraklat / kapat. */}
        {!radioInTray && <RadioFaceGate />}
        {/* Bildirim çanı (özel günler + Keşfet). Saat ve tarih header'da yok: Anasayfa'nın kaşında
            (ürün sahibi); çan her genişlikte yalnız ikon. */}
        {/* Canlı çeviri (Denetim Merkezi'nin solunda): konuşmayı anında yazıya döküp çevirir. */}
        <LiveTranslateGate />
        <VoiceNoteHost />
        {/* Denetim Merkezi (macOS'taki gibi çanın solunda): araçlar ve modlar tek pencerede. */}
        <DatasetSwitcher />
        <ControlCenterGate />
        <BellPopover />
        {/* Sohbeti sayfanın YANINDA açar (kenar çubuğundaki Sohbet tam sayfaya gider). Düğme TYRO'nun
            küresi: satırın sonunda, komşu simge düğmeleriyle aynı kutuda. */}
        {/* Telefonda yok (ürün sahibi): sohbete Anasayfa çubuğundan ve menüden gidilir. */}
        {!isMobile && <DockToggle open={dockOpen} onToggle={onToggleDock} />}
      </div>
    </header>
  )
}
