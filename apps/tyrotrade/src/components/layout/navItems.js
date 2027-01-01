import AiChat02Icon from "@hugeicons/core-free-icons/AiChat02Icon"
import ChartLineData01Icon from "@hugeicons/core-free-icons/ChartLineData01Icon"
import ClipboardIcon from "@hugeicons/core-free-icons/ClipboardIcon"
import Coins02Icon from "@hugeicons/core-free-icons/Coins02Icon"
import CompassIcon from "@hugeicons/core-free-icons/CompassIcon"
import DashboardSquare01Icon from "@hugeicons/core-free-icons/DashboardSquare01Icon"
import { DashboardSquare01Icon as AnimatedDashboardIcon } from "@/components/ui/dashboard-square-01"
import { ClipboardIcon as AnimatedClipboardIcon } from "@/components/ui/clipboard"
import { CompassIcon as AnimatedCompassIcon } from "@/components/ui/compass"


export const navWorkspace = [
  {
    id: "dashboard",
    labelKey: "nav.dashboard",
    icon: DashboardSquare01Icon,
    animatedIcon: AnimatedDashboardIcon,
    ready: true,
  },
  { id: "chat", labelKey: "nav.chat", icon: AiChat02Icon, ready: true },
]

export const navOperations = [
  { id: "em-overview", labelKey: "nav.emOverview", icon: ChartLineData01Icon, ready: true },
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
