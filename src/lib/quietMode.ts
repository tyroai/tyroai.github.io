export const FOCUS_MODE_KEY = "tyro-focus-mode-v1"

export function interruptsMuted(): boolean {
  if (typeof document !== "undefined" && document.documentElement.hasAttribute("data-present"))
    return true
  try {
    const until = JSON.parse(localStorage.getItem(FOCUS_MODE_KEY) ?? "null")?.until
    return typeof until === "number" && until > Date.now()
  } catch {
    return false
  }
}
