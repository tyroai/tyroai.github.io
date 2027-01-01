import AnalyticsUpIcon from "@hugeicons/core-free-icons/AnalyticsUpIcon"
import BalanceScaleIcon from "@hugeicons/core-free-icons/BalanceScaleIcon"
import BeanIcon from "@hugeicons/core-free-icons/BeanIcon"
import Calendar03Icon from "@hugeicons/core-free-icons/Calendar03Icon"
import ChartCandleIcon from "@hugeicons/core-free-icons/ChartCandleIcon"
import CornIcon from "@hugeicons/core-free-icons/CornIcon"
import CubeIcon from "@hugeicons/core-free-icons/CubeIcon"
import DashboardSquare01Icon from "@hugeicons/core-free-icons/DashboardSquare01Icon"
import DocumentValidationIcon from "@hugeicons/core-free-icons/DocumentValidationIcon"
import Globe02Icon from "@hugeicons/core-free-icons/Globe02Icon"
import MapsIcon from "@hugeicons/core-free-icons/MapsIcon"
import OilBarrelIcon from "@hugeicons/core-free-icons/OilBarrelIcon"
import WheatIcon from "@hugeicons/core-free-icons/WheatIcon"

export const PAGE_ICON = {
  "cbot-dashboard": DashboardSquare01Icon,
  "cbot-products": CornIcon,
  "cbot-crop-map": MapsIcon,
  "cbot-calendar": Calendar03Icon,
  "cbot-wasde": BalanceScaleIcon,
  "cbot-export-sales": Globe02Icon,
  "cbot-export-inspections": DocumentValidationIcon,
  "cbot-cot": ChartCandleIcon,
}

export const pageIcon = (id) => PAGE_ICON[id] ?? AnalyticsUpIcon

export const DOMAIN_ICON = {
  brand: DashboardSquare01Icon,
  wasde: BalanceScaleIcon,
  crop: MapsIcon,
  calendar: Calendar03Icon,
  sales: Globe02Icon,
  inspections: DocumentValidationIcon,
  cot: ChartCandleIcon,
}

export const PRODUCT_ICON = {
  corn: CornIcon,
  wheat: WheatIcon,
  soybean: BeanIcon,
  soymeal: BeanIcon,
  soyoil: OilBarrelIcon,
  sugar: CubeIcon,
}

const PRODUCT_KPI_PAGES = new Set(["cbot-crop-map", "cbot-calendar"])

export const kpiIcon = (pageId, product) => (PRODUCT_KPI_PAGES.has(pageId) && PRODUCT_ICON[product]) || pageIcon(pageId)
