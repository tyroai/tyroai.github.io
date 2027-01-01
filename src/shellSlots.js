import { lazy } from "react"
import { registerWidgetSlot } from "@/lib/widgetSlots"

// Yuva kayıtları (`lib/widgetSlots`): App'in parçası, bir özelliğin bileşenini başka bir özelliğe ya da
// kabuğa bağlamadan açar. Hepsi tembel: çizildiği yerde iner.

// Karşılama kartı Anasayfa'nın özelliğinde, panolar onu yuvadan çizer (`lib/widgetSlots`): kabuk
// kaydeder, özellikler birbirine bağlanmaz. Tembel: Anasayfa açılınca iner.
registerWidgetSlot(
  "tyro-welcome",
  lazy(() =>
    import("@/features/myspace/welcome/WelcomeCard").then((m) => ({ default: m.WelcomeCard })),
  ),
)
// Kadran kartı (Anasayfa'nın Kadran düzeni): aynı yol, yalnız o düzen açıkken iner.
registerWidgetSlot(
  "tyro-kadran",
  lazy(() =>
    import("@/features/myspace/kadran/KadranCard").then((m) => ({ default: m.KadranCard })),
  ),
)
// Takvim'in yeni toplantı ve yeni görev pencereleri: Planlama aynı pencereleri yuvadan açar.
registerWidgetSlot(
  "calendar-meeting-dialog",
  lazy(() =>
    import("@/features/calendar/LazyMeetingDialog").then((m) => ({ default: m.LazyMeetingDialog })),
  ),
)
registerWidgetSlot(
  "calendar-task-dialog",
  lazy(() =>
    import("@/features/calendar/LazyTaskDialog").then((m) => ({ default: m.LazyTaskDialog })),
  ),
)
// Takvim'in Anlat'ı (yazı/dikte kutusu ve çipler): Planlama'nın "Anlat"ı aynı kutuyu yuvadan açar.
registerWidgetSlot(
  "calendar-narrate",
  lazy(() =>
    import("@/features/calendar/narrate/NarrateSlot").then((m) => ({ default: m.NarrateSlot })),
  ),
)
// Kenar menüleri: kabuk (Sidebar) yuvadan çizer, bölümün paketi kabuğa bağlanmaz.
registerWidgetSlot(
  "section-nav:rm",
  lazy(() => import("@/features/rm/nav/RmSidebarNav")),
)
registerWidgetSlot(
  "section-nav:tibot",
  lazy(() => import("@/features/tibotreport/nav/TibotSidebarNav")),
)
