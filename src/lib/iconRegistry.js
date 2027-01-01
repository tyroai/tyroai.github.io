import { iconShardKey } from "./iconShard"
import AddInvoiceIcon from "@hugeicons/core-free-icons/AddInvoiceIcon"
import AiBookIcon from "@hugeicons/core-free-icons/AiBookIcon"
import AiBrain02Icon from "@hugeicons/core-free-icons/AiBrain02Icon"
import AiChipIcon from "@hugeicons/core-free-icons/AiChipIcon"
import AiLaptopIcon from "@hugeicons/core-free-icons/AiLaptopIcon"
import Analytics01Icon from "@hugeicons/core-free-icons/Analytics01Icon"
import AnalyticsUpIcon from "@hugeicons/core-free-icons/AnalyticsUpIcon"
import ArtificialIntelligenceIcon from "@hugeicons/core-free-icons/ArtificialIntelligence01Icon"
import CargoShipIcon from "@hugeicons/core-free-icons/CargoShipIcon"
import ChartHistogramIcon from "@hugeicons/core-free-icons/ChartHistogramIcon"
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
const shardIcons = {}
const shardLoads = {}
const SHARDS = import.meta.env.TYRO_ICON_SHARDS

export function getIconByName(name) {
  if (!name) return null
  return REGISTRY[name] ?? shardIcons[name] ?? fullSet?.[name] ?? null
}

export function loadIcon(name) {
  if (!name || getIconByName(name)) return Promise.resolve(getIconByName(name))
  if (!SHARDS) return loadFullIconSet().then(() => getIconByName(name))
  const key = iconShardKey(name)
  shardLoads[key] ??= fetch(`${import.meta.env.BASE_URL}${SHARDS}${key}.json`)
    .then((res) => {
      if (!res.ok) throw new Error(`HTTP ${res.status}`)
      return res.json()
    })
    .then((icons) => Object.assign(shardIcons, icons))
    .catch((err) => {
      delete shardLoads[key]
      throw err
    })
  return shardLoads[key].then(() => getIconByName(name))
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

export function isFullIconSetLoaded() {
  return fullSet !== null
}

export function searchIcons(query, limit = 150) {
  const source = fullSet
    ? Object.keys(fullSet).filter((name) => name.endsWith("Icon") && Array.isArray(fullSet[name]))
    : Object.keys(REGISTRY)
  const names = source.sort()
  const q = (query || "").trim().toLowerCase().replace(/icon$/, "")
  if (!q) return names.slice(0, limit)
  const results = []
  for (const name of names) {
    if (name.toLowerCase().includes(q)) {
      results.push(name)
      if (results.length >= limit) break
    }
  }
  return results
}
