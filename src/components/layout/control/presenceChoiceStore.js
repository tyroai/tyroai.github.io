const KEY = "tyro-presence-choice-v1"

export function readChoice() {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) ?? "null")
    return v && typeof v.choice === "string" && Number.isFinite(v.until) ? v : null
  } catch {
    return null
  }
}

export function writeChoice(value) {
  try {
    if (value) localStorage.setItem(KEY, JSON.stringify(value))
    else localStorage.removeItem(KEY)
  } catch {
  }
}
