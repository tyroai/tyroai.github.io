import { costCenterLabel } from "@/freight/data/costCenterLabels"
import { ENERGY_CENTERS } from "@/freight/lib/definitions/definitionsState"


const BASE = { trade: "/fixed-costs", energy: "/energy/fixed-costs" }

export function isFixedCostsPath(pathname = "") {
  return Object.values(BASE).some((p) => pathname === p || pathname.startsWith(`${p}/`))
}

export function fixedCostsBasePath(section = "trade") {
  return BASE[section] ?? BASE.trade
}

export function fixedCostsOverspentPath(period, section = "trade") {
  const qs = new URLSearchParams({ over: "1" });
  if (/^\d{4}-\d{2}$/.test(String(period ?? ""))) qs.set("period", period)
  return `${fixedCostsBasePath(section)}?${qs.toString()}`
}

export function alertSection(subject) {
  for (const raw of ENERGY_CENTERS) if (costCenterLabel(raw) === subject) return "energy"
  return "trade"
}

export function alertCenterName(alert) {
  const shared = alert.section === "energy" && alertSection(alert.subject) !== "energy"
  return shared ? `${alert.subject} · tyro Energy` : alert.subject
}

export function overspentLinks(items, period, canOpen = () => true) {
  const present = new Set(items.map((a) => a.section ?? alertSection(a.subject)))
  const sections = ["trade", "energy"].filter((s) => present.has(s) && canOpen(s))
  const mixed = sections.length > 1
  return sections.map((section) => ({
    section,
    path: fixedCostsOverspentPath(period, section),
    labelKey: !mixed ? "alerts.open" : section === "energy" ? "alerts.openEnergy" : "alerts.openTrade",
  }))
}
