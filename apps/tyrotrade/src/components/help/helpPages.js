import Analytics01Icon from "@hugeicons/core-free-icons/Analytics01Icon"
import AiChat02Icon from "@hugeicons/core-free-icons/AiChat02Icon"
import Calendar03Icon from "@hugeicons/core-free-icons/Calendar03Icon"
import ClipboardIcon from "@hugeicons/core-free-icons/ClipboardIcon"
import ColorsIcon from "@hugeicons/core-free-icons/ColorsIcon"
import CompassIcon from "@hugeicons/core-free-icons/CompassIcon"
import HelpCircleIcon from "@hugeicons/core-free-icons/HelpCircleIcon"
import MoneyBag02Icon from "@hugeicons/core-free-icons/MoneyBag02Icon"
import Notification01Icon from "@hugeicons/core-free-icons/Notification01Icon"
import Robot01Icon from "@hugeicons/core-free-icons/Robot01Icon"
import Search01Icon from "@hugeicons/core-free-icons/Search01Icon"
import Shield01Icon from "@hugeicons/core-free-icons/Shield01Icon"
import SquareLock02Icon from "@hugeicons/core-free-icons/SquareLock02Icon"

/**
 * Yardım içeriği (VERİ): sayfalar sidebar'daki gruplamayla aynı sırada (operasyon · çalışma alanı ·
 * hesabım · yönetim). `to` + `routeId` olan sayfa bir BAĞLANTIDIR ve yetkiye göre gizlenir
 * (`canOpenRoute`, sidebar / arama / komut paletinin çağırdığı aynı kapı); `to`su olup `routeId`si
 * olmayan Profilim sekmeleri herkese açık. `to`suz sayfa bir davranışı anlatır.
 * Metin anahtarları: `titleKey` (ekran adı, menüdekiyle aynı), `help.guides.<id>.{body,keys}`.
 * `faq`: sözlükteki `help.faq.qN` numaraları; numara KALICI (derin bağlantı), `to` varsa sorunun
 * "Sayfayı aç" bağlantısı sorunun durduğu yerden değil o yere gider.
 */
export const PAGES = [
  { id: "vessels", icon: CompassIcon, titleKey: "nav.vessels", to: "/vessels", routeId: "vessels", faq: [{ n: 1, to: "/data" }] },
  { id: "em", icon: Analytics01Icon, titleKey: "nav.emOverview", to: "/em-overview", routeId: "em-overview", faq: [] },
  { id: "fixedCosts", icon: MoneyBag02Icon, titleKey: "nav.fixedCosts", to: "/fixed-costs", routeId: "fixed-costs", faq: [{ n: 9 }, { n: 10 }] },
  { id: "data", icon: ClipboardIcon, titleKey: "nav.data", to: "/data", routeId: "data", faq: [] },
  { id: "chat", icon: AiChat02Icon, titleKey: "help.guides.chat.title", to: "/chat", routeId: "chat", faq: [{ n: 2 }, { n: 4 }] },
  { id: "panels", icon: Calendar03Icon, titleKey: "help.guides.panels.title", faq: [{ n: 5 }] },
  { id: "search", icon: Search01Icon, titleKey: "help.guides.search.title", faq: [] },
  { id: "theme", icon: ColorsIcon, titleKey: "help.guides.theme.title", to: "/profile?tab=preferences", faq: [] },
  { id: "access", icon: SquareLock02Icon, titleKey: "access.my.title", to: "/profile?tab=access", faq: [] },
  { id: "notifications", icon: Notification01Icon, titleKey: "profile.tab.notifyPermission", to: "/profile?tab=notifications", faq: [] },
  { id: "catalog", icon: Robot01Icon, titleKey: "profile.tabs.catalog", to: "/profile?tab=catalog", faq: [{ n: 3 }] },
  { id: "security", icon: Shield01Icon, titleKey: "nav.security", to: "/security", routeId: "security", faq: [] },
  { id: "general", icon: HelpCircleIcon, titleKey: "help.guides.general.title", faq: [{ n: 6 }, { n: 7 }, { n: 8 }] },
]
