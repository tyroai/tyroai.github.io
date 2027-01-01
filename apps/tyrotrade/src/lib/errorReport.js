
const ENDPOINT = import.meta.env.VITE_ERROR_ENDPOINT || ""
const VERSION = import.meta.env.VITE_APP_VERSION || "dev"
const RING_KEY = "tyrotrade-errors"
const RING_MAX = 20

const seen = new Map()
const DEDUPE_MS = 30_000

function readRing() {
  try {
    return JSON.parse(sessionStorage.getItem(RING_KEY) || "[]")
  } catch {
    return []
  }
}

export function recentErrors() {
  return readRing()
}

export function reportError(error, context = {}) {
  const message = String(error?.message ?? error ?? "unknown")
  const now = Date.now()
  const last = seen.get(message)
  if (last && now - last < DEDUPE_MS) return
  seen.set(message, now)

  const entry = {
    message: message.slice(0, 500),
    stack: String(error?.stack ?? "").split("\n").slice(0, 5).join("\n"),
    route: typeof location !== "undefined" ? location.pathname : "",
    version: VERSION,
    lang: typeof document !== "undefined" ? document.documentElement.lang : "",
    ua: typeof navigator !== "undefined" ? navigator.userAgent.slice(0, 120) : "",
    at: new Date(now).toISOString(),
    ...context,
  }

  try {
    const ring = readRing()
    ring.push(entry)
    sessionStorage.setItem(RING_KEY, JSON.stringify(ring.slice(-RING_MAX)))
  } catch {
  }

  if (ENDPOINT) {
    try {
      const blob = new Blob([JSON.stringify(entry)], { type: "application/json" })
      if (!navigator.sendBeacon?.(ENDPOINT, blob)) {
        void fetch(ENDPOINT, { method: "POST", body: blob, keepalive: true }).catch(() => {})
      }
    } catch {
    }
  }
}

let installed = false

export function installGlobalErrorReporting() {
  if (installed || typeof window === "undefined") return
  installed = true
  window.addEventListener("error", (e) => {
    reportError(e.error ?? e.message, { source: "window.onerror" })
  })
  window.addEventListener("unhandledrejection", (e) => {
    reportError(e.reason, { source: "unhandledrejection" })
  })
}
