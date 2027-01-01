export const CALM_HOME_KEY = "tyro-calm-home-v1"
const REVEAL_KEY = "tyro-calm-home-reveal"

export function isOffHours(at: Date): boolean {
  const day = at.getDay()
  if (day === 0 || day === 6) return true
  const h = at.getHours()
  return h < 7 || h >= 19
}

export function calmHomeOn(): boolean {
  try {
    return localStorage.getItem(CALM_HOME_KEY) === "1"
  } catch {
    return false
  }
}

export function setCalmHome(on: boolean): void {
  try {
    if (on) localStorage.setItem(CALM_HOME_KEY, "1")
    else localStorage.removeItem(CALM_HOME_KEY)
  } catch {
  }
}

export function calmRevealed(): boolean {
  try {
    return sessionStorage.getItem(REVEAL_KEY) === "1"
  } catch {
    return false
  }
}

export function revealCalm(): void {
  try {
    sessionStorage.setItem(REVEAL_KEY, "1")
  } catch {
  }
}

export function calmNow(at: Date = new Date()): boolean {
  return calmHomeOn() && isOffHours(at) && !calmRevealed()
}
