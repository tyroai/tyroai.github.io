export type Density = "comfortable" | "compact"

export const DENSITY_KEY = "tyro-density-v1"
export const DENSITY_EVENT = "tyro-density"

export function readDensity(): Density {
  try {
    return localStorage.getItem(DENSITY_KEY) === "compact" ? "compact" : "comfortable"
  } catch {
    return "comfortable"
  }
}

export function applyDensity(value: Density = readDensity()): void {
  const root = document.documentElement
  if (value === "compact") root.dataset.density = "compact"
  else delete root.dataset.density
}

export function setDensity(value: Density): void {
  try {
    if (value === "compact") localStorage.setItem(DENSITY_KEY, "compact")
    else localStorage.removeItem(DENSITY_KEY)
  } catch {
  }
  applyDensity(value)
  window.dispatchEvent(new Event(DENSITY_EVENT))
}
