import { TRAY_PANEL } from "../headerWidgets/trayIcon"

const OWN = { market: () => import("../headerWidgets/faces/MarketPanel"), ...TRAY_PANEL }
const asked = new Set()

export function preloadPanel(id) {
  if (asked.has(id)) return
  asked.add(id)
  const load = OWN[id] ?? (() => import("../headerWidgets/HeaderWidgetBody"))
  load().catch(() => asked.delete(id))
}
