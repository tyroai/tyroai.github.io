
const AUTH_RESPONSE = /[?#].*(code=|error=|state=)/

const POPUP_NAME_PREFIX = "msal."

export function isMsalOwnedWindow() {
  if (typeof window === "undefined") return false
  if (window.__MSAL_RENEWAL_FRAME__) return true
  if (!AUTH_RESPONSE.test(window.location.href)) return false
  const inIframe = Boolean(window.parent && window.parent !== window)
  const inMsalPopup = Boolean(
    window.opener &&
    window.opener !== window &&
    typeof window.name === "string" &&
    window.name.indexOf(POPUP_NAME_PREFIX) === 0,
  )
  return inIframe || inMsalPopup
}

export async function runMsalRedirectBridge() {
  try {
    const { broadcastResponseToMainFrame } = await import("@azure/msal-browser/redirect-bridge")
    await broadcastResponseToMainFrame()
  } catch (err) {
    console.info("[msal] redirect bridge failed:", err?.errorCode || err?.message || err)
    try {
      window.close()
    } catch {
    }
  }
}
