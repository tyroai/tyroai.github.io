import Analytics01Icon from "@hugeicons/core-free-icons/Analytics01Icon"
import ChampionIcon from "@hugeicons/core-free-icons/ChampionIcon"
import DashboardSquare01Icon from "@hugeicons/core-free-icons/DashboardSquare01Icon"
import HourglassIcon from "@hugeicons/core-free-icons/HourglassIcon"
import Building03Icon from "@hugeicons/core-free-icons/Building03Icon"
import Structure01Icon from "@hugeicons/core-free-icons/Structure01Icon"
import Tag01Icon from "@hugeicons/core-free-icons/Tag01Icon"
import UserGroupIcon from "@hugeicons/core-free-icons/UserGroupIcon"

export const APP = "tyroTicket"

// Sıra yöneticinin sorusu: ne oldu · en çok kim, nereden, ne · ne değişti · ne hakkında · kimden · kim çözüyor ·
// ne bekliyor · neden. Kenar menüsü gruplar, telefondaki şerit aynı sırayla.
export const GROUPS = [
  {
    key: "summary",
    tabs: [
      ["overview", DashboardSquare01Icon],
      ["stats", ChampionIcon],
      ["compare", Analytics01Icon],
    ],
  },
  {
    key: "detail",
    tabs: [
      ["topics", Tag01Icon],
      ["depts", Building03Icon],
      ["teams", UserGroupIcon],
    ],
  },
  {
    key: "action",
    tabs: [
      ["backlog", HourglassIcon],
      ["roots", Structure01Icon],
    ],
  },
]
export const TAB_NAMES = GROUPS.flatMap((g) => g.tabs.map(([name]) => name))
export const tabOf = (params) =>
  TAB_NAMES.includes(params.get("tab")) ? params.get("tab") : TAB_NAMES[0]
