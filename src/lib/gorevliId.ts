import { msalInstance, OBO_SCOPE } from "@/lib/msal"

/**
 * Görevlilerin (`api/selfservice`, `api/tyro`) istediği kimlik belgesi: MSAL'ın ID token'ı. Görevli
 * kiracıyı, uygulamayı ve süreyi doğrular, kişiyi belgeden bulur. Alınamazsa `null`.
 */
export async function gorevliIdToken(force: boolean): Promise<string | null> {
  const account = msalInstance.getActiveAccount() ?? msalInstance.getAllAccounts()[0]
  if (!account) return null
  try {
    const out = await msalInstance.acquireTokenSilent({
      scopes: ["openid", "profile"],
      account,
      forceRefresh: force,
    })
    return out.idToken || null
  } catch {
    return null
  }
}

/**
 * Görevliye kişi adına (OBO) iş yaptırmak için erişim belgesi (`api://…/access_as_user`). Görevli
 * bunu kendi sırrıyla Graph ya da ERP belgesine çevirir. Alınamazsa `null`.
 */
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
