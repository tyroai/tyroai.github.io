import AddInvoiceIcon from "@hugeicons/core-free-icons/AddInvoiceIcon"
import AiBookIcon from "@hugeicons/core-free-icons/AiBookIcon"
import AiBrain02Icon from "@hugeicons/core-free-icons/AiBrain02Icon"
import AiChipIcon from "@hugeicons/core-free-icons/AiChipIcon"
import AiLaptopIcon from "@hugeicons/core-free-icons/AiLaptopIcon"
import Analytics01Icon from "@hugeicons/core-free-icons/Analytics01Icon"
import AnalyticsUpIcon from "@hugeicons/core-free-icons/AnalyticsUpIcon"
import ArtificialIntelligenceIcon from "@hugeicons/core-free-icons/ArtificialIntelligence01Icon"
import CargoShipIcon from "@hugeicons/core-free-icons/CargoShipIcon"
import ChartLineData01Icon from "@hugeicons/core-free-icons/ChartLineData01Icon"
import ChartHistogramIcon from "@hugeicons/core-free-icons/ChartHistogramIcon"
import ClipboardIcon from "@hugeicons/core-free-icons/ClipboardIcon"
import Coins02Icon from "@hugeicons/core-free-icons/Coins02Icon"
import CompassIcon from "@hugeicons/core-free-icons/CompassIcon"
import DocumentValidationIcon from "@hugeicons/core-free-icons/DocumentValidationIcon"
import Office365Icon from "@hugeicons/core-free-icons/Office365Icon"
import Package01Icon from "@hugeicons/core-free-icons/Package01Icon"
import Robot01Icon from "@hugeicons/core-free-icons/Robot01Icon"
import SignatureIcon from "@hugeicons/core-free-icons/SignatureIcon"
import Target02Icon from "@hugeicons/core-free-icons/Target02Icon"
import Telescope02Icon from "@hugeicons/core-free-icons/Telescope02Icon"

const REGISTRY = {
  AddInvoiceIcon,
  AiBookIcon,
  AiBrain02Icon,
  AiChipIcon,
  AiLaptopIcon,
  Analytics01Icon,
  AnalyticsUpIcon,
  ArtificialIntelligenceIcon,
  CargoShipIcon,
  ChartHistogramIcon,
  ChartLineData01Icon,
  ClipboardIcon,
  Coins02Icon,
  CompassIcon,
  DocumentValidationIcon,
  Office365Icon,
  Package01Icon,
  Robot01Icon,
  SignatureIcon,
  Target02Icon,
  Telescope02Icon,
}

let fullSet = null
let fullSetPromise = null

export function getIconByName(name) {
  if (!name) return null
  return REGISTRY[name] ?? fullSet?.[name] ?? null
}

export function loadFullIconSet() {
  if (fullSet) return Promise.resolve(fullSet)
  fullSetPromise ??= import("@hugeicons/core-free-icons")
    .then((mod) => {
      fullSet = mod
      return mod
    })
    .catch((err) => {
      fullSetPromise = null
      throw err
    })
  return fullSetPromise
}

export { REGISTRY as iconRegistry }
