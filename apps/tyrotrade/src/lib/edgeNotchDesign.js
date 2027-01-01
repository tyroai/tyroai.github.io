const KEY = "tyrotrade-edge-notch-design-v1"
const EVENT = "tyrotrade:edge-notch-design"

export const EDGE_NOTCH_DESIGNS = ["palette", "glassLight", "glassBrand"]
export const DEFAULT_EDGE_NOTCH_DESIGN = "glassLight"

export const EDGE_NOTCH_DESIGN_ATTR = {
  palette: "palette",
  glassLight: "glass-light",
  glassBrand: "glass-brand",
}

const VALID = new Set(EDGE_NOTCH_DESIGNS)

export function readEdgeNotchDesign() {
  if (typeof window === "undefined") return DEFAULT_EDGE_NOTCH_DESIGN
  try {
    const v = window.localStorage.getItem(KEY)
    return VALID.has(v) ? v : DEFAULT_EDGE_NOTCH_DESIGN
  } catch {
    return DEFAULT_EDGE_NOTCH_DESIGN
  }
}

export function writeEdgeNotchDesign(id) {
  if (typeof window === "undefined" || !VALID.has(id)) return
  try {
    window.localStorage.setItem(KEY, id)
  } catch {
  }
  window.dispatchEvent(new Event(EVENT))
}

export function subscribeEdgeNotchDesign(callback) {
  window.addEventListener(EVENT, callback)
  window.addEventListener("storage", callback)
  return () => {
    window.removeEventListener(EVENT, callback)
    window.removeEventListener("storage", callback)
  }
}
