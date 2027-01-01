const KEY = "tyrotrade-shared-calendars"

export function readSharedCalendars() {
  try {
    const raw = window.localStorage.getItem(KEY)
    const list = raw ? JSON.parse(raw) : []
    if (!Array.isArray(list)) return []
    return list
      .filter((p) => p && typeof p.address === "string" && p.address.includes("@"))
      .map((p) => ({ address: p.address, name: typeof p.name === "string" && p.name ? p.name : p.address }))
  } catch {
    return []
  }
}

export function writeSharedCalendars(list) {
  try {
    window.localStorage.setItem(KEY, JSON.stringify(list))
  } catch {
  }
}
