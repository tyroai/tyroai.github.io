import { InteractionRequiredAuthError } from "@azure/msal-browser"
import { msalInstance, freightRequest, ensureMsalInitialized } from "@/lib/msal"

function activeAccount() {
  const accounts = msalInstance.getAllAccounts()
  if (accounts.length === 0) {
    throw new Error("[freight-auth] No signed-in account; sign in first.")
  }
  return msalInstance.getActiveAccount() ?? accounts[0]
}

export async function acquireDataverseToken(): Promise<string> {
  await ensureMsalInitialized()
  const account = activeAccount()
  try {
    const result = await msalInstance.acquireTokenSilent({ ...freightRequest, account })
    return result.accessToken
  } catch (err) {
    if (err instanceof InteractionRequiredAuthError) {
      await msalInstance.acquireTokenRedirect({ ...freightRequest, account })
      throw err
    }
    throw err
  }
}

export async function refreshDataverseToken(): Promise<string> {
  await ensureMsalInitialized()
  const account = activeAccount()
  const result = await msalInstance.acquireTokenSilent({
    ...freightRequest,
    account,
    forceRefresh: true,
  })
  return result.accessToken
}
