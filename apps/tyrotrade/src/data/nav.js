import Activity01Icon from "@hugeicons/core-free-icons/Activity01Icon"
import AiChat02Icon from "@hugeicons/core-free-icons/AiChat02Icon"
import AppStoreIcon from "@hugeicons/core-free-icons/AppStoreIcon"
import DashboardCircleIcon from "@hugeicons/core-free-icons/DashboardCircleIcon"
import HelpCircleIcon from "@hugeicons/core-free-icons/HelpCircleIcon"
import Settings02Icon from "@hugeicons/core-free-icons/Settings02Icon"

export const navGroups = [
  {
    id: "workspace",
    labelKey: "nav.workspace",
    items: [
      { id: "dashboard", labelKey: "nav.dashboard", icon: DashboardCircleIcon, active: true },
      { id: "apps", labelKey: "nav.apps", icon: AppStoreIcon },
      { id: "activity", labelKey: "nav.activity", icon: Activity01Icon },
    ],
  },
  {
    id: "tools",
    labelKey: "nav.tools",
    items: [
      { id: "chat", labelKey: "nav.chat", icon: AiChat02Icon, comingSoon: true },
      { id: "settings", labelKey: "nav.settings", icon: Settings02Icon, comingSoon: true },
      { id: "help", labelKey: "nav.help", icon: HelpCircleIcon },
    ],
  },
]
