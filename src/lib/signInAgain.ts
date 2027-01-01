import { loginRequest, msalInstance } from "@/lib/msal"
import { reconnectSession } from "@/lib/reconnect"
import { sessionRestored } from "@/lib/sessionHealth"

const BLOCKED = new Set(["popup_window_error", "empty_window_error"])

export async function signInAgain(): Promise<boolean> {
  const account = msalInstance.getActiveAccount() ?? msalInstance.getAllAccounts()[0]
  try {
    const out = await msalInstance.acquireTokenPopup({ scopes: loginRequest.scopes, account })
    if (account && out.account?.homeAccountId !== account.homeAccountId) return false
    sessionRestored()
    return true
  } catch (err) {
    if (BLOCKED.has((err as { errorCode?: string } | null)?.errorCode ?? ""))
      await reconnectSession(msalInstance)
    return false
  }
}
