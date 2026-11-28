import { msalInstance } from "./msal"

/**
 * tyroTrade ara servisi (`/api/trade/<işlem>`, Static Web App'in yönetilen fonksiyonu) — tarayıcı
 * tarafı. Kimlik belgesi (MSAL ID token) `X-Tyro-Id` başlığında gider; servis kişiyi belgeden ve
 * yetki tablosundan bulur. Kişi adına (OBO) işlemler için bu API'nin erişim belgesi `X-Tyro-Obo`da:
 * servis onu kişinin Dataverse / D365 / Fabric belgesine çevirir, istek kişinin kendisi olarak gider.
 * Belge: docs/integrations/ara-servis.md.
 */

const BASE = "/api/trade"
// Ara servisin uygulama kaydı (TYRO Trade Web App) › Expose an API. Sır değil.
const API_SCOPE =
  import.meta.env.VITE_TRADE_API_SCOPE || "api://00000000-0000-4000-8000-000000000ade/access_as_user"
const TIMEOUT_MS = 30_000

export class TradeApiError extends Error {
  /** `status` 0 = ağ; `code` servisin hata kodu (session-expired, forbidden, not-configured…). */
  constructor(status, code) {
    super(code || `HTTP ${status}`)
    this.status = status
    this.code = code
  }
}

const account = () => msalInstance.getActiveAccount() ?? msalInstance.getAllAccounts()[0]

async function idToken(force) {
  if (!account()) return null
  try {
    const out = await msalInstance.acquireTokenSilent({
      scopes: ["openid", "profile"],
      account: account(),
      forceRefresh: force,
    })
    return out.idToken || null
  } catch {
    return null
  }
}

// Sessiz alınamazsa (onay verilmemiş) başlık gitmez; servis kişi adına işlemde `obo-missing` der.
async function oboToken() {
  if (!account()) return null
  try {
    const out = await msalInstance.acquireTokenSilent({ scopes: [API_SCOPE], account: account() })
    return out.accessToken || null
  } catch {
    return null
  }
}

/**
 * Ara servisin kimlik başlıkları (`X-Tyro-Id`, varsa `X-Tyro-Obo`); oturum yoksa `null`.
 * `force`: kimlik belgesini tazele (servis `session-expired` dediğinde).
 */
export async function tradeAuthHeaders(force = false) {
  const [id, obo] = await Promise.all([idToken(force), oboToken()])
  if (!id) return null
  return { "X-Tyro-Id": id, ...(obo && { "X-Tyro-Obo": obo }) }
}

async function send(op, { method, query, body, timeoutMs }, token, obo) {
  const qs = query ? `?${new URLSearchParams(query)}` : ""
  try {
    return await fetch(`${BASE}/${encodeURIComponent(op)}${qs}`, {
      method,
      headers: {
        "X-Tyro-Id": token,
        ...(obo && { "X-Tyro-Obo": obo }),
        ...(body !== undefined && { "Content-Type": "application/json" }),
      },
      ...(body !== undefined && { body: JSON.stringify(body) }),
      cache: "no-store",
      signal: AbortSignal.timeout(timeoutMs),
    })
  } catch {
    throw new TradeApiError(0, "network")
  }
}

/**
 * Ara servise tek istek; belge süresi dolmuşsa (401) bir kez tazelenip yeniden.
 * `timeoutMs`: sunucusu daha uzun bekleyen işlem (ör. Power BI) kendi sınırını verir.
 * @param {string} op
 * @param {{ method?: string, query?: Record<string, string>, body?: unknown, timeoutMs?: number }} [options]
 * @returns {Promise<unknown>}
 */
export async function tradeCall(
  op,
  { method = "GET", query = undefined, body = undefined, timeoutMs = TIMEOUT_MS } = {},
) {
  const [first, obo] = await Promise.all([idToken(false), oboToken()])
  if (!first) throw new TradeApiError(401, "session-expired")
  let res = await send(op, { method, query, body, timeoutMs }, first, obo)
  let data = await res.json().catch(() => null)
  // Yalnız kimlik belgesinin süresi dolduysa bir kez tazele; `obo-missing` tazelemeyle geçmez.
  if (res.status === 401 && data?.error === "session-expired") {
    const token = await idToken(true)
    if (!token) throw new TradeApiError(401, "session-expired")
    res = await send(op, { method, query, body, timeoutMs }, token, obo)
    data = await res.json().catch(() => null)
  }
  if (!res.ok) throw new TradeApiError(res.status, data?.error ?? null)
  return data
}
