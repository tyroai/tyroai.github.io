import { InteractionRequiredAuthError, InteractionType } from "@azure/msal-browser"


const INTERACTION_CODES = new Set([
  "interaction_required",
  "login_required",
  "consent_required",
  "invalid_grant",
  "no_tokens_found",
  "refresh_token_expired",
])

export function isInteractionRequired(err) {
  if (!err) return false
  if (err instanceof InteractionRequiredAuthError) return true
  return INTERACTION_CODES.has(err.errorCode)
}

const SILENT_RENEWAL_CODES = new Set([
  "timed_out",
  "monitor_window_timeout",
  "iframe_closed_prematurely",
  "redirect_bridge_empty_response",
])

const CONSENT = /consent_required|AADSTS6500[14]|AADSTS9009[45]/
export function isConsentMissing(err) {
  if (!err) return false
  const text = [err.errorCode, err.subError, err.errorMessage, err.message].filter(Boolean)
  return CONSENT.test(text.join(" "))
}

export function isSilentRenewalFailure(err) {
  return Boolean(err) && SILENT_RENEWAL_CODES.has(err.errorCode)
}

export function signalsExpiry(error, interactionType) {
  return (
    isInteractionRequired(error) ||
    (interactionType === InteractionType.Silent && isSilentRenewalFailure(error))
  )
}

const PROBE_SCOPES = ["User.Read"]

export async function isSessionAlive(instance) {
  return (await probeSession(instance)) !== "dead"
}

export async function probeSession(instance, scopes = PROBE_SCOPES) {
  const account = instance.getActiveAccount() ?? instance.getAllAccounts()[0]
  if (!account) return "alive"
  if (typeof navigator !== "undefined" && navigator.onLine === false) return "unknown"

  try {
    await instance.acquireTokenSilent({
      scopes,
      account,
      forceRefresh: true,
    })
    return "alive"
  } catch (err) {
    if (isConsentMissing(err)) return "unknown"
    if (!isInteractionRequired(err) && !isSilentRenewalFailure(err)) {
      console.info(
        "[session] belirteç tazelenemedi ama süre dolması değil:",
        err?.errorCode || err?.message || err,
      )
      return "unknown"
    }
    console.info("[session] yenileme belirteci ölü:", err?.errorCode || err?.message)
    return "dead"
  }
}

export async function clearLocalSession(instance) {
  try {
    await instance.clearCache()
  } catch (err) {
    console.warn("[session] önbellek temizlenemedi:", err?.message || err)
  }
}
