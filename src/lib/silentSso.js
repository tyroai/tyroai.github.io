
import { CONFIG_CACHE_KEY } from "@/lib/configCache"
import { readDevAuthBypass } from "@/lib/devAuth"
import { isPublicPage } from "@/lib/publicPages"

const ATTEMPTED_KEY = "tyro-sso-attempted"
const SIGNED_OUT_KEY = "tyro-signed-out"

const KILLED_BY_ENV =
  import.meta.env.VITE_DISABLE_SILENT_SSO === "1" ||
  import.meta.env.VITE_DISABLE_SILENT_SSO === "true"

function killedByUrl() {
  try {
    return new URLSearchParams(window.location.search).get("nosso") === "1"
  } catch {
    return false
  }
}

export function isSignedOut() {
  try {
    return window.localStorage.getItem(SIGNED_OUT_KEY) === "1"
  } catch {
    return false
  }
}

export function markSignedOut() {
  try {
    window.localStorage.setItem(SIGNED_OUT_KEY, "1")
    if (window.localStorage.getItem(SIGNED_OUT_KEY) === "1") return
  } catch {
  }
  try {
    window.localStorage.removeItem(CONFIG_CACHE_KEY)
    window.localStorage.setItem(SIGNED_OUT_KEY, "1")
  } catch {
    console.warn(
      "[sso] sign-out marker could not be persisted — a new tab may silently sign back in",
    )
  }
}

export function clearSignedOut() {
  try {
    window.localStorage.removeItem(SIGNED_OUT_KEY)
  } catch {
  }
}

function hasAttemptedThisTab() {
  try {
    return window.sessionStorage.getItem(ATTEMPTED_KEY) === "1"
  } catch {
    return true
  }
}

export function shouldAttemptSilentSso({ msalInstance, redirectError }) {
  if (KILLED_BY_ENV || killedByUrl()) return false
  if (readDevAuthBypass()) return false
  if (typeof window !== "undefined" && isPublicPage(window.location.pathname)) return false
  if (redirectError) return false
  if (hasAttemptedThisTab()) return false
  if (isSignedOut()) return false
  if (typeof navigator !== "undefined" && navigator.onLine === false) return false
  if (typeof window !== "undefined" && window.parent && window.parent !== window) return false
  if (msalInstance.getAllAccounts().length > 0) return false
  return true
}

export async function attemptSilentSso(msalInstance, baseRequest) {
  try {
    window.sessionStorage.setItem(ATTEMPTED_KEY, "1")
  } catch {
    return false
  }
  try {
    await msalInstance.loginRedirect({ ...baseRequest, prompt: "none" })
    return true
  } catch (err) {
    if (import.meta.env.DEV) {
      console.info("[sso] silent attempt did not start:", err?.errorCode || err?.message || err)
    }
    return false
  }
}

const EXPECTED_SILENT_ERRORS = new Set([
  "login_required",
  "interaction_required",
  "consent_required",
  "account_selection_required",
  "no_account_error",
  "monitor_window_timeout",
])

export function isExpectedSilentError(err) {
  return EXPECTED_SILENT_ERRORS.has(err?.errorCode)
}
