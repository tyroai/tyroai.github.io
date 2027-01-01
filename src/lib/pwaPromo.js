export const PROMO_KEY = "tyro-pwa-promo-v1"
export const PROMO_LATER_KEY = "tyro-pwa-promo-later"
export const PROMO_MIN_VISITS = 2

const EMPTY = { visits: 0, dismissed: false }
let state = null
const listeners = new Set()

function readVisits() {
  try {
    return Number(JSON.parse(localStorage.getItem(PROMO_KEY) ?? "null")?.visits) || 0
  } catch {
    return 0
  }
}

function readLater() {
  try {
    return sessionStorage.getItem(PROMO_LATER_KEY) === "1"
  } catch {
    return false
  }
}

function writeVisits(visits) {
  try {
    localStorage.setItem(PROMO_KEY, JSON.stringify({ visits }))
  } catch {
  }
}

export function promoState() {
  if (state) return state
  if (typeof window === "undefined") return EMPTY
  state = { visits: readVisits() + 1, dismissed: readLater() }
  writeVisits(state.visits)
  return state
}

export function subscribePromo(fn) {
  listeners.add(fn)
  return () => listeners.delete(fn)
}

export function dismissPromo() {
  state = { ...promoState(), dismissed: true }
  try {
    sessionStorage.setItem(PROMO_LATER_KEY, "1")
  } catch {
  }
  listeners.forEach((fn) => fn())
}

export function promoVisible(promo, pwa) {
  return !promo.dismissed && promo.visits >= PROMO_MIN_VISITS && (pwa.canPrompt || pwa.ios)
}

export function resetPromoForTest() {
  state = null
}
