
const STORAGE_KEY = "tyro-favorites-v1"
const KINDS = new Set(["agent", "aiApp", "businessApp"])

const nameKey = (name) => (name ?? "").trim().toLowerCase()

const EMPTY = []

let snapshot = read()
const listeners = new Set()

function read() {
  if (typeof window === "undefined") return EMPTY
  try {
    const parsed = JSON.parse(window.localStorage.getItem(STORAGE_KEY) ?? "[]")
    if (!Array.isArray(parsed)) return EMPTY
    const seen = new Set()
    const clean = []
    for (const entry of parsed) {
      if (!entry || !KINDS.has(entry.kind) || typeof entry.id !== "string") continue
      const key = entry.kind + ":" + entry.id
      if (seen.has(key)) continue
      seen.add(key)
      clean.push({
        kind: entry.kind,
        id: entry.id,
        name: typeof entry.name === "string" ? entry.name : "",
      })
    }
    return clean
  } catch {
    return EMPTY
  }
}

function write(next) {
  snapshot = next
  if (typeof window !== "undefined") {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next))
    } catch {
    }
  }
  for (const cb of listeners) cb()
}

export function favoriteMatches(entry, kind, item) {
  if (!entry || entry.kind !== kind || !item) return false
  if (entry.id === item.id) return true
  return !!entry.name && nameKey(entry.name) === nameKey(item.name)
}

export function subscribeFavorites(cb) {
  listeners.add(cb)
  return () => listeners.delete(cb)
}

export function getFavorites() {
  return snapshot
}

export function getFavoritesServerSnapshot() {
  return EMPTY
}

export function isFavorite(kind, item) {
  return snapshot.some((entry) => favoriteMatches(entry, kind, item))
}

export function addFavorite(kind, item) {
  if (!KINDS.has(kind) || !item?.id || isFavorite(kind, item)) return
  write([...snapshot, { kind, id: item.id, name: item.name ?? "" }])
}

export function removeFavorite(kind, item) {
  const next = snapshot.filter((entry) => !favoriteMatches(entry, kind, item))
  if (next.length !== snapshot.length) write(next)
}

export function toggleFavorite(kind, item) {
  if (isFavorite(kind, item)) {
    removeFavorite(kind, item)
    return false
  }
  addFavorite(kind, item)
  return isFavorite(kind, item)
}

if (typeof window !== "undefined") {
  window.addEventListener("storage", (e) => {
    if (e.key !== STORAGE_KEY) return
    snapshot = read()
    for (const cb of listeners) cb()
  })
}
