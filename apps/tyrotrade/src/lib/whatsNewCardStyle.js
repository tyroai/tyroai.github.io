const STORAGE_KEY = "tyrotrade-whatsnew-card-v1"
const EVENT = "tyrotrade:whatsnew-card"

export const WHATS_NEW_CARD_STYLES = ["speakinglight", "speakinggravity", "palantir"]

export const WHATS_NEW_MINI_HEIGHT_PX = 71

export const WHATS_NEW_CARD_HEIGHT_PX = {
  speakinglight: 268,
  speakinggravity: 268,
  palantir: 273,
}

export const DEFAULT_WHATS_NEW_CARD_STYLE = "speakinggravity"

const VALID = new Set(WHATS_NEW_CARD_STYLES)

export function readWhatsNewCardStyle() {
  if (typeof window === "undefined") return DEFAULT_WHATS_NEW_CARD_STYLE
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    return raw && VALID.has(raw) ? raw : DEFAULT_WHATS_NEW_CARD_STYLE
  } catch {
    return DEFAULT_WHATS_NEW_CARD_STYLE
  }
}

export function writeWhatsNewCardStyle(id) {
  if (typeof window === "undefined") return
  const next = VALID.has(id) ? id : DEFAULT_WHATS_NEW_CARD_STYLE
  try {
    window.localStorage.setItem(STORAGE_KEY, next)
  } catch {
  }
  window.dispatchEvent(new Event(EVENT))
}

export function subscribeWhatsNewCardStyle(callback) {
  window.addEventListener(EVENT, callback)
  window.addEventListener("storage", callback)
  return () => {
    window.removeEventListener(EVENT, callback)
    window.removeEventListener("storage", callback)
  }
}

export const WHATS_NEW_MINIMIZABLE_STYLES = ["speakinglight", "speakinggravity", "palantir"]

export function canMinimizeWhatsNewCard(id) {
  return WHATS_NEW_MINIMIZABLE_STYLES.includes(id)
}

const MINIMIZED_KEY = {
  desktop: "tyrotrade-whatsnew-minimized-v1",
  mobile: "tyrotrade-whatsnew-minimized-mobile-v1",
}
const MINIMIZED_DEFAULT = { desktop: true, mobile: true }
const MINIMIZED_EVENT = "tyrotrade:whatsnew-minimized"

export function readWhatsNewMinimized(surface = "desktop") {
  const fallback = MINIMIZED_DEFAULT[surface] ?? false
  if (typeof window === "undefined") return fallback
  try {
    const raw = window.localStorage.getItem(MINIMIZED_KEY[surface])
    return raw === null ? fallback : raw === "1"
  } catch {
    return fallback
  }
}

export function writeWhatsNewMinimized(surface, value) {
  if (typeof window === "undefined") return
  try {
    window.localStorage.setItem(MINIMIZED_KEY[surface], value ? "1" : "0")
  } catch {
  }
  window.dispatchEvent(new Event(MINIMIZED_EVENT))
}

export function subscribeWhatsNewMinimized(callback) {
  window.addEventListener(MINIMIZED_EVENT, callback)
  window.addEventListener("storage", callback)
  return () => {
    window.removeEventListener(MINIMIZED_EVENT, callback)
    window.removeEventListener("storage", callback)
  }
}
