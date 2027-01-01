import { onSessionClear, PERSONAL_STORAGE } from "@/lib/sessionCache"
const PREFIX = PERSONAL_STORAGE.dismissedAlerts.prefix

export const dismissedKey = (accountId) => `${PREFIX}:${accountId || "anon"}`

const storage = () => {
  try {
    return window.sessionStorage ?? null
  } catch {
    return null
  }
}

export function readDismissed(key) {
  try {
    const list = JSON.parse(storage()?.getItem(key) ?? "[]")
    return Array.isArray(list) ? list.filter((x) => typeof x === "string") : []
  } catch {
    return []
  }
}

export function writeDismissed(key, list) {
  try {
    storage()?.setItem(key, JSON.stringify(list))
  } catch {
  }
}

export function clearDismissedAlerts() {
  try {
    const store = storage()
    if (!store) return
    for (let i = store.length - 1; i >= 0; i -= 1) {
      const key = store.key(i)
      if (key?.startsWith(PREFIX)) store.removeItem(key)
    }
  } catch {
  }
}
onSessionClear(clearDismissedAlerts)
