const KEY = "tyro-shared-calendars"

let cached = { raw: undefined, list: [] }
let memoryOnly = false
const listeners = new Set()

function parse(raw) {
  try {
    const list = raw ? JSON.parse(raw) : []
    if (!Array.isArray(list)) return []
    return list
      .filter((p) => p && typeof p.address === "string" && p.address.includes("@"))
      .map((p) => ({
        address: p.address,
        name: typeof p.name === "string" && p.name ? p.name : p.address,
      }))
  } catch {
    return []
  }
}

function readRaw() {
  try {
    return window.localStorage.getItem(KEY)
  } catch {
    return null
  }
}

export function readSharedCalendars() {
  if (memoryOnly) return cached.list
  const raw = readRaw()
  if (raw !== cached.raw) cached = { raw, list: parse(raw) }
  return cached.list
}

export function writeSharedCalendars(list) {
  const raw = JSON.stringify(list)
  cached = { raw, list }
  try {
    window.localStorage.setItem(KEY, raw)
  } catch {
    memoryOnly = true
  }
  listeners.forEach((fn) => fn())
}

export function subscribeSharedCalendars(fn) {
  listeners.add(fn)
  const onStorage = (e) => (e.key === KEY || e.key === null) && fn()
  window.addEventListener("storage", onStorage)
  return () => {
    listeners.delete(fn)
    window.removeEventListener("storage", onStorage)
  }
}
