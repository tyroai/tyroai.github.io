import { msalInstance } from "./msal"


const BASE = "/api/trade"
const API_SCOPE =
  import.meta.env.VITE_TRADE_API_SCOPE || "api://a87afffc-443d-406d-82f3-6466e498e1ca/access_as_user"
const TIMEOUT_MS = 30_000

export class TradeApiError extends Error {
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

export const tradeIdToken = () => idToken(false)

async function oboToken() {
  if (!account()) return null
  try {
    const out = await msalInstance.acquireTokenSilent({ scopes: [API_SCOPE], account: account() })
    return out.accessToken || null
  } catch {
    return null
  }
}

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

export async function tradeCall(
  op,
  { method = "GET", query = undefined, body = undefined, timeoutMs = TIMEOUT_MS } = {},
) {
  const [first, obo] = await Promise.all([idToken(false), oboToken()])
  if (!first) throw new TradeApiError(401, "session-expired")
  let res = await send(op, { method, query, body, timeoutMs }, first, obo)
  let data = await res.json().catch(() => null)
  if (res.status === 401 && data?.error === "session-expired") {
    const token = await idToken(true)
    if (!token) throw new TradeApiError(401, "session-expired")
    res = await send(op, { method, query, body, timeoutMs }, token, obo)
    data = await res.json().catch(() => null)
  }
  if (!res.ok) throw new TradeApiError(res.status, data?.error ?? null)
  return data
}
