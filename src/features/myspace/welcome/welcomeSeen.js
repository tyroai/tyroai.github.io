let shown = false
const OFF_KEY = "tyro-welcome-off"
const PHONE = "(max-width: 767.98px) and (min-height: 501px) and (pointer: coarse)"

function turnedOff() {
  try {
    return window.sessionStorage.getItem(OFF_KEY) === "1"
  } catch {
    return false
  }
}

export function markWelcomeSeen() {
  shown = true
}

export const welcomeDue = () =>
  typeof window !== "undefined" &&
  !shown &&
  !turnedOff() &&
  Boolean(window.matchMedia?.(PHONE).matches)
