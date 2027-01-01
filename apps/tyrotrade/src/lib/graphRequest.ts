import type { AccountInfo, IPublicClientApplication } from "@azure/msal-browser"
import { ensureMsalInitialized } from "@/lib/msal"


export const GRAPH_BASE = "https://graph.microsoft.com/v1.0"

export const STATUS = {
  ready: "ready",
  denied: "denied",
  error: "error",
  unauthenticated: "unauthenticated",
} as const

export type GraphStatus = (typeof STATUS)[keyof typeof STATUS]
export type GraphMethod = "GET" | "POST" | "PATCH" | "DELETE"
export type GraphRead = "json" | "none" | "blob"

export interface GraphReady<T> {
  status: typeof STATUS.ready
  data?: T | null
  blob?: Blob
}

export interface GraphFailure {
  status: Exclude<GraphStatus, "ready">
  httpStatus?: number
  code?: string
  error?: string
  detail?: string
}

export type GraphResult<T = unknown> = GraphReady<T> | GraphFailure

export interface GraphRequestOptions {
  method?: GraphMethod
  path: string
  scopes: string[]
  headers?: Record<string, string>
  body?: unknown
  contentType?: string
  retry?: number
  timeoutMs?: number
  read?: GraphRead
  quiet?: boolean
}

export type MsalInstance = IPublicClientApplication | null | undefined
export type MsalAccount = AccountInfo | null | undefined

const RETRY: Record<GraphMethod, Set<number>> = {
  GET: new Set([429, 502, 503, 504]),
  PATCH: new Set([429, 502, 503, 504]),
  POST: new Set([429]),
  DELETE: new Set([429]),
}
const RETRY_CAP_MS = 8000
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms))

function delayMs(res: Response | null, attempt: number): number {
  const header = Number(res?.headers?.get?.("Retry-After"))
  const base = Number.isFinite(header) && header > 0 ? header * 1000 : 1000 * 2 ** attempt
  return Math.min(base + Math.random() * 250, RETRY_CAP_MS)
}

async function graphError(res: Response): Promise<{ code: string; message: string }> {
  try {
    const j = (await res.json()) as { error?: { code?: string; message?: string } } | null
    return { code: j?.error?.code ?? "", message: j?.error?.message ?? "" }
  } catch {
    return { code: "", message: "" }
  }
}

export async function graphRequest<T = unknown>(
  instance: MsalInstance,
  account: MsalAccount,
  opts: GraphRequestOptions,
): Promise<GraphResult<T>> {
  const {
    method = "GET",
    path,
    scopes,
    headers = {},
    body,
    contentType,
    retry = 0,
    read = "json",
    quiet,
    timeoutMs,
  } = opts
  if (!instance || !account) return { status: STATUS.unauthenticated }

  let token: string
  try {
    await ensureMsalInitialized()
    token = (await instance.acquireTokenSilent({ scopes, account })).accessToken
  } catch (err) {
    const e = err as { errorCode?: string; name?: string; message?: string } | null
    const code = e?.errorCode ?? e?.name ?? "interaction_required"
    if (!quiet) console.warn(`[graph] silent token for ${scopes.join(", ")} failed: ${code}`, e?.message ?? "")
    return { status: STATUS.denied, error: code, detail: code }
  }

  const url = path.startsWith("http") ? path : `${GRAPH_BASE}${path}`
  const init: RequestInit = {
    method,
    headers: {
      Authorization: `Bearer ${token}`,
      ...(body === undefined ? {} : { "Content-Type": contentType ?? "application/json" }),
      ...headers,
    },
    ...(body === undefined ? {} : { body: contentType ? String(body) : JSON.stringify(body) }),
  }

  const timeout: GraphFailure = { status: STATUS.error, error: "timeout", detail: "timeout" }

  for (let attempt = 0; ; attempt++) {
    const ctl = timeoutMs ? new AbortController() : null
    let timedOut = false
    const timer = ctl
      ? setTimeout(() => {
          timedOut = true
          ctl.abort()
        }, timeoutMs)
      : undefined
    try {
      let res: Response
      try {
        res = await fetch(url, ctl ? { ...init, signal: ctl.signal } : init)
      } catch (err) {
        if (timedOut) return timeout
        if (attempt < retry && method === "GET") {
          await wait(delayMs(null, attempt))
          continue
        }
        return { status: STATUS.error, error: (err as Error)?.message ?? "network", detail: "network" }
      }
      if (!res.ok) {
        if (attempt < retry && RETRY[method].has(res.status)) {
          await wait(delayMs(res, attempt))
          continue
        }
        const { code, message } = await graphError(res)
        const detail = [res.status, code].filter(Boolean).join(" ")
        const denied = res.status === 401 || res.status === 403
        return denied
          ? { status: STATUS.denied, httpStatus: res.status, code, detail }
          : { status: STATUS.error, httpStatus: res.status, code, error: message, detail }
      }
      if (read === "none") return { status: STATUS.ready }
      if (read === "blob") {
        try {
          return { status: STATUS.ready, blob: await res.blob() }
        } catch {
          return timedOut ? timeout : { status: STATUS.error, error: "read", detail: "read" }
        }
      }
      try {
        return { status: STATUS.ready, data: (await res.json()) as T }
      } catch {
        return timedOut ? timeout : { status: STATUS.error, error: "parse", detail: "parse" }
      }
    } finally {
      if (timer) clearTimeout(timer)
    }
  }
}
