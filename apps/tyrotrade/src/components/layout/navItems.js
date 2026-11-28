import AiChat02Icon from "@hugeicons/core-free-icons/AiChat02Icon"
import ChartLineData01Icon from "@hugeicons/core-free-icons/ChartLineData01Icon"
import ClipboardIcon from "@hugeicons/core-free-icons/ClipboardIcon"
import Coins02Icon from "@hugeicons/core-free-icons/Coins02Icon"
import CompassIcon from "@hugeicons/core-free-icons/CompassIcon"
import DashboardSquare01Icon from "@hugeicons/core-free-icons/DashboardSquare01Icon"
import { DashboardSquare01Icon as AnimatedDashboardIcon } from "@/components/ui/dashboard-square-01"
import { ClipboardIcon as AnimatedClipboardIcon } from "@/components/ui/clipboard"
import { CompassIcon as AnimatedCompassIcon } from "@/components/ui/compass"

/**
 * Trade menüsünün öğeleri: kenar çubuğu (`Sidebar.jsx`) ve telefondaki alt sekme çubuğu
 * (`MobileTabBar.jsx`) aynı listeyi okur; iki yüzey ayrışmasın diye tek yerde.
 */

// 1 — Workspace: Dashboard leads, because it is where the app opens.
export const navWorkspace = [
  // `animatedIcon` NavMain tarafından `icon` yerine basılır; ikisi aynı
  // glif, biri hareketli. `icon` fallback olarak duruyor.
  {
    id: "dashboard",
    labelKey: "nav.dashboard",
    icon: DashboardSquare01Icon,
    animatedIcon: AnimatedDashboardIcon,
    ready: true,
  },
  { id: "chat", labelKey: "nav.chat", icon: AiChat02Icon, ready: true },
]

// 2 — Operations: what this app is FOR. E.M Overview leads: it is the read
// you start the day with, before drilling into a specific voyage. Data
// Management is last — it feeds the other two rather than being read itself.
export const navOperations = [
  { id: "em-overview", labelKey: "nav.emOverview", icon: ChartLineData01Icon, ready: true },
  // Pusula, GEMİ değil: bu bir sayfa: seferlerin nerede olduğunu izlemek.
  // Gemiyi temsil eden ikon (proje kartı, detay panelindeki hero görseli)
  // `freight/icons.tsx` içindeki `Ship` olarak duruyor ve öyle kalmalı.
  {
    id: "vessels",
    labelKey: "nav.vessels",
    icon: CompassIcon,
    animatedIcon: AnimatedCompassIcon,
    ready: true,
  },
  { id: "fixed-costs", labelKey: "nav.fixedCosts", icon: Coins02Icon, ready: true },
  {
    id: "data",
    labelKey: "nav.data",
    icon: ClipboardIcon,
    animatedIcon: AnimatedClipboardIcon,
    ready: true,
  },
]
