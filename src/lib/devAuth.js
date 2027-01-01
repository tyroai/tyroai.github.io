const DEV_AUTH_BYPASS_KEY = "tyro-dev-auth"

export function readDevAuthBypass() {
  if (!import.meta.env.DEV || typeof window === "undefined") return false
  const param = new URLSearchParams(window.location.search).get("devauth")
  if (param === "1") window.sessionStorage.setItem(DEV_AUTH_BYPASS_KEY, "1")
  if (param === "0") window.sessionStorage.removeItem(DEV_AUTH_BYPASS_KEY)
  return window.sessionStorage.getItem(DEV_AUTH_BYPASS_KEY) === "1"
}

const DEV_ADMIN_KEY = "tyro-dev-admin"

export function readDevAppAdmin() {
  if (!import.meta.env.DEV || typeof window === "undefined" || !readDevAuthBypass()) return false
  const param = new URLSearchParams(window.location.search).get("devadmin")
  if (param === "1") window.sessionStorage.setItem(DEV_ADMIN_KEY, "1")
  if (param === "0") window.sessionStorage.removeItem(DEV_ADMIN_KEY)
  return window.sessionStorage.getItem(DEV_ADMIN_KEY) === "1"
}
