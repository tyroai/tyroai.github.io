import { onSessionClear } from "@/lib/sessionCache"

const TTL = 60_000
let parked = null

export function parkNarrated(kind, preset) {
  parked = { kind, preset, at: Date.now() }
}

const GRACE = 2_000

export function takeNarrated(kind) {
  const p = parked
  if (!p || p.kind !== kind) return null
  const now = Date.now()
  if (p.takenAt ? now - p.takenAt > GRACE : now - p.at > TTL) {
    parked = null
    return null
  }
  p.takenAt ??= now
  return p.preset
}

onSessionClear(() => {
  parked = null
}, "narrateHandoff")
