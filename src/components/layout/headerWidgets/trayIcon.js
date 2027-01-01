import Target02Icon from "@hugeicons/core-free-icons/Target02Icon"
import { TRAY_LIVE, TRAY_PANEL, TRAY_TILE, WIDGET_ICON } from "@/features/widgets/widgetIcons"

const TRAY_ONLY = { horizon: Target02Icon }

export const trayIcon = (id) => TRAY_ONLY[id] ?? WIDGET_ICON[id]

export { TRAY_LIVE }

export { TRAY_PANEL }

export { TRAY_TILE }
