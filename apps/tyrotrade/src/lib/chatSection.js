import { isNonAgroPath } from "@/nonagro/routes"

export const ENERGY_MARKER = "[tyro Energy]"

export function chatSectionOf(pathname) {
  return isNonAgroPath(pathname || "") ? "energy" : "trade"
}

export function withSectionMarker(text, pathname) {
  const t = String(text ?? "")
  if (chatSectionOf(pathname) !== "energy" || !t.trim() || t.trimStart().startsWith(ENERGY_MARKER)) return t
  return `${ENERGY_MARKER} ${t}`
}

export function currentPathname() {
  return typeof window === "undefined" ? "" : window.location?.pathname || ""
}

export const ENERGY_TOPICS = new Set(["sabit-giderler"])

export function topicsForSection(topics, starters, section) {
  if (section !== "energy") return { topics, starters }
  return { topics: topics.filter((tp) => ENERGY_TOPICS.has(tp.id)), starters: [] }
}
