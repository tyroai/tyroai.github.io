import { msalInstance, OBO_SCOPE } from "@/lib/msal"

type MsalError = { errorCode?: string; subError?: string; errorMessage?: string; message?: string }

export function tokenErrorReason(err: unknown): string {
  const e = err as MsalError | null | undefined
  const aad = /AADSTS\d+/.exec(`${e?.errorMessage ?? ""} ${e?.message ?? ""}`)?.[0]
  return [e?.errorCode, e?.subError, aad].filter(Boolean).join(" · ") || "unknown"
}

let reason = ""
export const idTokenFailure = () => reason

export async function gorevliIdToken(force: boolean): Promise<string | null> {
  const account = msalInstance.getActiveAccount() ?? msalInstance.getAllAccounts()[0]
  if (!account) {
    reason = "no_account"
    return null
  }
  try {
    const out = await msalInstance.acquireTokenSilent({
      scopes: ["openid", "profile"],
      account,
      forceRefresh: force,
    })
    if (!out.idToken) reason = "no_id_token"
    return out.idToken || null
  } catch (err) {
    reason = tokenErrorReason(err)
    return null
  }
}

export async function gorevliOboToken(): Promise<string | null> {
  const account = msalInstance.getActiveAccount() ?? msalInstance.getAllAccounts()[0]
  if (!account) return null
  try {
    const out = await msalInstance.acquireTokenSilent({ scopes: [OBO_SCOPE], account })
    return out.accessToken || null
  } catch {
    return null
  }
}
