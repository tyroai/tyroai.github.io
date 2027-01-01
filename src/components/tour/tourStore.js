export const STORE_KEY = "tyro-tours-v1"
const LEGACY_KEY = "tyro-myspace-tour-v2"

function storage() {
  try {
    const ls = window.localStorage
    ls.setItem("tyro-tours-probe", "1")
    ls.removeItem("tyro-tours-probe")
    return ls
  } catch {
    return null
  }
}

export function tourState() {
  const ls = storage()
  if (!ls) return { writable: false, off: true, seen: {} }
  let saved = {}
  try {
    const raw = JSON.parse(ls.getItem(STORE_KEY) ?? "{}")
    if (raw && typeof raw === "object") saved = raw
  } catch {
  }
  const seen = { ...(saved.seen && typeof saved.seen === "object" ? saved.seen : {}) }
  const legacy = ls.getItem(LEGACY_KEY)
  if (legacy && legacy !== "e2e") seen.home = Math.max(Number(seen.home) || 0, 2)
  return { writable: true, off: Boolean(saved.off) || legacy === "e2e", seen }
}

export const seenVersion = (id) => Number(tourState().seen[id]) || 0

export function markSeen(id, version) {
  const ls = storage()
  if (!ls) return
  const { off, seen } = tourState()
  seen[id] = Math.max(Number(seen[id]) || 0, version)
  try {
    ls.setItem(STORE_KEY, JSON.stringify(off ? { off, seen } : { seen }))
    if (ls.getItem(LEGACY_KEY) !== "e2e") ls.removeItem(LEGACY_KEY)
  } catch {
  }
}

export function resetTours() {
  try {
    window.localStorage.removeItem(STORE_KEY)
    window.localStorage.removeItem(LEGACY_KEY)
  } catch {
  }
}

export function pendingSteps(def, seen) {
  if (seen >= def.version) return null
  if (!seen) return { steps: def.steps, delta: false }
  const fresh = def.steps.filter((s) => (s.since ?? 1) > seen)
  return fresh.length ? { steps: fresh, delta: true } : null
}
