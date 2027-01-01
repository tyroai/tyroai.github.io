import { InteractionRequiredAuthError } from "@azure/msal-browser"
import { resetSilentSsoAttempt } from "./silentSso"


const INTERACTION_CODES = new Set([
  "interaction_required",
  "login_required",
  "consent_required",
  "invalid_grant",
  "no_tokens_found",
])

export function isInteractionRequired(err) {
  if (!err) return false
  if (err instanceof InteractionRequiredAuthError) return true
  return INTERACTION_CODES.has(err.errorCode)
}

const PROBE_SCOPES = ["User.Read"]

export async function isSessionAlive(instance) {
  const account = instance.getActiveAccount() ?? instance.getAllAccounts()[0]
  if (!account) return true
  if (typeof navigator !== "undefined" && navigator.onLine === false) return true

  try {
    await instance.acquireTokenSilent({
      scopes: PROBE_SCOPES,
      account,
      forceRefresh: true,
    })
    return true
  } catch (err) {
    if (!isInteractionRequired(err)) {
      console.info(
        "[session] belirteç tazelenemedi ama süre dolması değil:",
        err?.errorCode || err?.message || err,
      )
      return true
    }
    console.info("[session] yenileme belirteci ölü:", err?.errorCode || err?.message)
    return false
  }
}

export async function clearLocalSession(instance) {
  try {
    await instance.clearCache()
  } catch (err) {
    console.warn("[session] önbellek temizlenemedi:", err?.message || err)
  }
}

export async function probeSession(instance) {
  const account = instance.getActiveAccount() ?? instance.getAllAccounts()[0]
  if (!account) return true
  if (typeof navigator !== "undefined" && navigator.onLine === false) return true
  try {
    await instance.acquireTokenSilent({ scopes: PROBE_SCOPES, account })
    return true
  } catch (err) {
    return !isInteractionRequired(err)
  }
}

export async function reenterSession(instance) {
  await clearLocalSession(instance)
  resetSilentSsoAttempt()
  window.location.replace(`${import.meta.env.BASE_URL}login`)
}

const LATE_REENTER_KEY = "tyrotrade-session-reenter"
const LATE_REENTER_COOLDOWN_MS = 10 * 60_000

export async function reenterAfterLateVerdict(instance) {
  try {
    const last = Number(window.sessionStorage.getItem(LATE_REENTER_KEY) || 0)
    if (Date.now() - last < LATE_REENTER_COOLDOWN_MS) return false
    window.sessionStorage.setItem(LATE_REENTER_KEY, String(Date.now()))
  } catch {
    return false
  }
  await reenterSession(instance)
  return true
}
