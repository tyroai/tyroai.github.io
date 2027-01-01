const ORDER = []

const SLOT_FREED = "tyrotrade:startup-slot"

const candidates = new Set()
let claimed = false

export function declareStartupCandidate(id, isCandidate) {
  if (isCandidate) candidates.add(id)
  else candidates.delete(id)
}

export function claimStartupModal(id) {
  if (claimed) return false
  const mine = ORDER.indexOf(id)
  if (mine < 0) return false
  for (let i = 0; i < mine; i += 1) {
    if (candidates.has(ORDER[i])) return false
  }
  claimed = true
  return true
}

export function releaseStartupModal() {
  if (!claimed) return
  claimed = false
  if (typeof window !== "undefined") window.dispatchEvent(new Event(SLOT_FREED))
}

export { SLOT_FREED }

export function __resetStartupModal() {
  candidates.clear()
  claimed = false
}
