const SNAPSHOT_KEY = "tyrotrade-alerts-v1"

const SNAPSHOT_VERSION = 3

export function ownerHash(identity) {
  let h = 5381
  const s = String(identity || "")
  for (let i = 0; i < s.length; i += 1) h = ((h << 5) + h + s.charCodeAt(i)) | 0
  return (h >>> 0).toString(36)
}
const SEEN_KEY = "tyrotrade-alerts-seen-v1"

let ranThisLoad = false

export function hasAlertsRunThisLoad() {
  return ranThisLoad
}

export function markAlertsRunThisLoad() {
  ranThisLoad = true
}

export function clearAlertsRanFlag() {
  ranThisLoad = false
}

export function readAlertSnapshot(owner) {
  if (typeof window === "undefined") return null
  try {
    const raw = window.localStorage.getItem(SNAPSHOT_KEY)
    if (!raw) return null
    const snap = JSON.parse(raw)
    if (!snap || !Array.isArray(snap.items)) return null
    if (snap.v !== SNAPSHOT_VERSION) return null
    if (owner && snap.owner && snap.owner !== owner) return null
    return snap
  } catch {
    return null
  }
}

export function writeAlertSnapshot(snapshot) {
  if (typeof window === "undefined") return
  try {
    window.localStorage.setItem(SNAPSHOT_KEY, JSON.stringify({ ...snapshot, v: SNAPSHOT_VERSION }))
    window.dispatchEvent(new Event("tyrotrade:alerts"))
  } catch {
  }
}

export function snapshotIsStale(snapshot, staleAfterMs, nowMs) {
  if (!snapshot?.at) return true
  const at = Date.parse(snapshot.at)
  return !Number.isFinite(at) || nowMs - at > staleAfterMs
}

export function severityTier(absUsd) {
  const v = Math.abs(absUsd || 0)
  if (v < 10_000) return 0
  if (v < 50_000) return 1
  if (v < 250_000) return 2
  return 3
}

export function fingerprint(ruleId, key, period, tier) {
  return `${ruleId}|${key}|${period}|s${tier}`
}

export function readSeen() {
  if (typeof window === "undefined") return new Set()
  try {
    const raw = window.localStorage.getItem(SEEN_KEY)
    const list = raw ? JSON.parse(raw) : []
    return new Set(Array.isArray(list) ? list : [])
  } catch {
    return new Set()
  }
}

const MAX_SEEN = 200

export function markSeen(prints) {
  if (typeof window === "undefined" || !prints?.length) return
  try {
    const merged = [...readSeen(), ...prints]
    const kept = merged.slice(Math.max(0, merged.length - MAX_SEEN))
    window.localStorage.setItem(SEEN_KEY, JSON.stringify(kept))
    window.dispatchEvent(new Event("tyrotrade:alerts"))
  } catch {
  }
}

export function sumOverrun(items) {
  if (!items?.length) return 0
  let n = 0
  for (const it of items) n += it.overrunUsd || 0
  return n
}

export function unseenItems(snapshot) {
  if (!snapshot?.items?.length) return []
  const seen = readSeen()
  return snapshot.items.filter((it) => !seen.has(it.fingerprint))
}
