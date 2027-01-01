import { isCbotPath } from "@/cbot/routes"
import { isNonAgroPath } from "@/nonagro/routes"

export const SHARED_PATHS = new Set(["/profile", "/whats-new", "/help"])

let last = null

export function appOf(pathname) {
  if (isCbotPath(pathname)) return "cbot"
  if (isNonAgroPath(pathname)) return "nonagro"
  return "trade"
}

export function appScopeFor(pathname) {
  if (SHARED_PATHS.has(pathname)) return last ?? "trade"
  last = appOf(pathname)
  return last
}

export function initialScope() {
  if (typeof window === "undefined") return "trade"
  const base = (import.meta.env?.BASE_URL ?? "/").replace(/\/$/, "")
  const path = window.location.pathname
  return appScopeFor(base && path.startsWith(base) ? path.slice(base.length) || "/" : path)
}

export function prefKey(name, scope) {
  return scope === "trade" ? `tyrotrade-${name}` : `tyrotrade-${scope}-${name}`
}

export const OTHER_SCOPES = ["cbot", "nonagro"]

export function readPref(name, scope) {
  if (typeof window === "undefined") return null
  try {
    return window.localStorage.getItem(prefKey(name, scope))
  } catch {
    return null
  }
}

export function savePref(name, scope, value) {
  try {
    window.localStorage.setItem(prefKey(name, scope), value)
  } catch {
  }
}
