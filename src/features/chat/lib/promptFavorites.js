
const STORAGE_KEY = "tyro-prompt-favorites-v1"

const listeners = new Set()

let cachedRaw = null
let cachedList = []

const EMPTY = []

function readRaw() {
  try {
    return window.localStorage.getItem(STORAGE_KEY) ?? "[]"
  } catch {
    return "[]"
  }
}

export function getPromptFavorites() {
  const raw = readRaw()
  if (raw === cachedRaw) return cachedList
  cachedRaw = raw
  try {
    const parsed = JSON.parse(raw)
    cachedList = Array.isArray(parsed) ? parsed.filter((x) => typeof x === "string" && x) : []
  } catch {
    cachedList = []
  }
  return cachedList
}

export function getPromptFavoritesServerSnapshot() {
  return EMPTY
}

export function subscribePromptFavorites(cb) {
  listeners.add(cb)
  return () => listeners.delete(cb)
}

function write(next) {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next))
  } catch {
  }
  cachedRaw = null
  for (const cb of listeners) cb()
}

export function isPromptFavorite(key) {
  return !!key && getPromptFavorites().includes(key)
}

export function togglePromptFavorite(key) {
  if (!key) return
  const cur = getPromptFavorites()
  const next = cur.includes(key) ? cur.filter((k) => k !== key) : [key, ...cur]
  write(next)
}

export function reorderPromptFavorites(keys) {
  const cur = getPromptFavorites()
  const next = keys.filter((k) => cur.includes(k))
  for (const k of cur) if (!next.includes(k)) next.push(k)
  write(next)
}

if (typeof window !== "undefined") {
  window.addEventListener("storage", (e) => {
    if (e.key !== STORAGE_KEY) return
    cachedRaw = null
    for (const cb of listeners) cb()
  })
}
