import { msalInstance, OBO_SCOPE } from "@/lib/msal"

type MsalError = { errorCode?: string; subError?: string; errorMessage?: string; message?: string }

/** MSAL hatasının kısa nedeni: kodlar ve AADSTS numarası; ileti (hesap bilgisi taşıyabilir) yok. */
export function tokenErrorReason(err: unknown): string {
  const e = err as MsalError | null | undefined
  const aad = /AADSTS\d+/.exec(`${e?.errorMessage ?? ""} ${e?.message ?? ""}`)?.[0]
  return [e?.errorCode, e?.subError, aad].filter(Boolean).join(" · ") || "unknown"
}

let reason = ""
/** Kimlik belgesinin son alınamama nedeni (hata kaydı için). */
export const idTokenFailure = () => reason

/**
 * Görevlilerin (`api/selfservice`, `api/tyro`) istediği kimlik belgesi: MSAL'ın ID token'ı. Görevli
 * kiracıyı, uygulamayı ve süreyi doğrular, kişiyi belgeden bulur. Alınamazsa `null`.
 */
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
