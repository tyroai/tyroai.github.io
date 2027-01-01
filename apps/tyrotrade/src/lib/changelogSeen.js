const KEY = "tyrotrade-changelog-seen-v1"

const PREFIX = "tyrotrade-"

export function isReturningBrowser() {
  if (typeof window === "undefined") return false
  try {
    for (let i = 0; i < window.localStorage.length; i += 1) {
      const k = window.localStorage.key(i)
      if (k && k.startsWith(PREFIX) && k !== KEY) return true
    }
    return false
  } catch {
    return false
  }
}

export function readSeenId() {
  if (typeof window === "undefined") return null
  try {
    return window.localStorage.getItem(KEY)
  } catch {
    return null
  }
}

const EVENT = "tyrotrade:changelog-seen"

export function writeSeenId(id) {
  if (typeof window === "undefined" || !id) return
  try {
    if (window.localStorage.getItem(KEY) === id) return
    window.localStorage.setItem(KEY, id)
  } catch {
  }
  window.dispatchEvent(new Event(EVENT))
}

export function subscribeSeenId(callback) {
  window.addEventListener(EVENT, callback)
  window.addEventListener("storage", callback)
  return () => {
    window.removeEventListener(EVENT, callback)
    window.removeEventListener("storage", callback)
  }
}
