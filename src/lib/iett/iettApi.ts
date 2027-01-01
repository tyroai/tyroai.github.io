import { msalInstance } from "@/lib/msal"
import { readDevAuthBypass } from "@/lib/devAuth"

export type IettErrorKind = "auth" | "busy" | "upstream" | "bad" | "network"

export class IettError extends Error {
  kind: IettErrorKind
  constructor(kind: IettErrorKind) {
    super(`iett:${kind}`)
    this.kind = kind
  }
}

export type IettOp = "arrivals" | "lines" | "search" | "positions" | "route" | "schedule" | "stop"

async function idToken(force: boolean): Promise<string | null> {
  if (readDevAuthBypass()) return null
  const account = msalInstance.getActiveAccount() ?? msalInstance.getAllAccounts()[0]
  if (!account) throw new IettError("auth")
  try {
    const result = await msalInstance.acquireTokenSilent({
      scopes: ["openid", "profile"],
      account,
      forceRefresh: force,
    })
    return result.idToken || null
  } catch {
    throw new IettError("auth")
  }
}

const KIND: Record<number, IettErrorKind> = { 400: "bad", 401: "auth", 429: "busy" }

export async function iettRequest<T>(op: IettOp, params: Record<string, string>): Promise<T> {
  const url = `/api/iett/${op}?${new URLSearchParams(params)}`
  const send = async (token: string | null) => {
    try {
      return await fetch(url, {
        headers: token ? { "X-Tyro-Id": token } : {},
        cache: "no-store",
        signal: AbortSignal.timeout(12_000),
      })
    } catch {
      throw new IettError("network")
    }
  }
  let token = await idToken(false)
  let res = await send(token)
  if (res.status === 401 && token) {
    token = await idToken(true)
    res = await send(token)
  }
  if (!res.ok) throw new IettError(KIND[res.status] ?? "upstream")
  return (await res.json()) as T
}
