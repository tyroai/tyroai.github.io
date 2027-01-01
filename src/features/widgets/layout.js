import { knownPaletteId } from "@/data/palettes"
import { REGISTRY } from "./registry"

const HALF = "@[34rem]/myspace:col-span-2"
export const ZONES = ["left", "main", "more"]

const DEFAULT_ORDER = [
  ["tyro-welcome", "left"],
  ["ask", "left"],
  ["brief", "main", true],
  ["next-meeting", "main"],
  ["rhythm", "main", true],
  ["help", "main"],
  ["pending-mail", "more"],
  ["planner", "more"],
  ["tyro-fx", "more"],
  ["team-today", "more", true],
  ["holiday", "more"],
  ["travel", "more"],
  ["market", "more", true],
  ["focus", "more", true],
  ["outcomes", "more", true],
  ["focus-window", "more"],
  ["tyro-translate", "more", true],
]

export const CATALOG = REGISTRY

export const RENAMED = { "radio-list": "radio" }

export const MERGED = { week: "rhythm", suggest: "focus", nudge: "help", tibot: "tibot-rings" }

export const BOARD_RETIRED = {
  radio: "tyro-radio-disc",
  weather: "tyro-welcome",
  "weather-plain": "tyro-welcome",
  intro: "tyro-welcome",
  "tyro-master": "tyro-welcome",
}

export const onBoard = (id) => Boolean(CATALOG[id]) && CATALOG[id].board !== false

export const TWINS = {
  weather: { to: "weather-plain", label: "widgets.weather.greeting", on: true },
  "weather-plain": { to: "weather", label: "widgets.weather.greeting", on: false },
}

export const STANDARD_LOOKS = ["standard", "light", "dark", "glass", "palette"]
export const looksOf = (id) =>
  CATALOG[id]?.looks === false ? [] : (CATALOG[id]?.looks ?? STANDARD_LOOKS)

export const widgetAvailable = (id, pageAccess) => {
  const need = REGISTRY[id]?.access
  return !need || Boolean(pageAccess?.[need])
}

export function validLook(id, value) {
  if (typeof value !== "string") return false
  const [base, palette, ...rest] = value.split(":")
  if (rest.length || !looksOf(id).includes(base)) return false
  return palette === undefined || knownPaletteId(palette) === palette
}

export const spanOf = (zone, wide) => (zone !== "left" && wide ? HALF : "")

const toLayout = (order) => order.map(([id, zone, wide]) => ({ id, zone, wide: Boolean(wide) }))

export const DEFAULT_LAYOUT = toLayout(DEFAULT_ORDER)

export const HOME_LAYOUT = toLayout([
  ["tyro-welcome", "left"],
  ["ask", "left"],
  ["rhythm", "main"],
  ["next-meeting", "main"],
  ["brief", "main", true],
  ["focus", "main"],
  ["help", "main"],
])

export const BOARDS = {
  pano: {
    id: "pano",
    key: "tyro-widgets-layout-v1",
    version: 7,
    zones: ZONES,
    defaults: DEFAULT_LAYOUT,
    addZone: "more",
    labels: { bar: "widgets.editBar" },
  },
  home: {
    id: "home",
    key: "tyro-home-layout-v1",
    version: 4,
    zones: ["left", "main"],
    defaults: HOME_LAYOUT,
    addZone: "main",
    labels: { bar: "widgets.editBarHome" },
    tour: {
      "tyro-welcome": "welcome",
      "tyro-kadran": "kadran",
    },
  },
}
