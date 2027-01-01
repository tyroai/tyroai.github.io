const VERSION_KEY = "tyrotrade-defaults-v"
const VERSION = "4"

const PREVIOUS_DEFAULT_PALETTE = "ocean-breeze"

export function applyDefaultsMigration() {
  try {
    if (window.localStorage.getItem(VERSION_KEY) === VERSION) return
    if (window.localStorage.getItem("tyrotrade-palette") === PREVIOUS_DEFAULT_PALETTE) {
      window.localStorage.removeItem("tyrotrade-palette")
    }
    window.localStorage.setItem(VERSION_KEY, VERSION)
  } catch {
  }
}
