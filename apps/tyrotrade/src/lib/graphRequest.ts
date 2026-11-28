import type { AccountInfo, IPublicClientApplication } from "@azure/msal-browser"
import { ensureMsalInitialized } from "@/lib/msal"

/**
 * Graph isteğinin iskeleti (OneNote okuma/yazma için; `lib/graph.js` yalnız okur ve JSON bekler):
 * sessiz belirteç → fetch → hatayı duruma çevirme → geçici hatada yeniden deneme. Asla fırlatmaz:
 * her sonuç `{ status, … }` (`graph.js`taki "sessiz ya da hiç" kuralı aynen geçerli).
 *
 * tyroAI'daki `graphRequest`in sadeleşmişi: neden kodları (`errorCause`) ve döngü bekçisi yok;
 * `detail` Graph'ın kendi hata kodu ya da MSAL kodu, kişisel veri içermez.
 */

export const GRAPH_BASE = "https://graph.microsoft.com/v1.0"

export const STATUS = {
  ready: "ready",
  denied: "denied",
  error: "error",
  unauthenticated: "unauthenticated",
} as const

export type GraphStatus = (typeof STATUS)[keyof typeof STATUS]
export type GraphMethod = "GET" | "POST" | "PATCH" | "DELETE"
/** Başarılı gövdenin biçimi; varsayılan `json`. */
export type GraphRead = "json" | "none" | "blob"

export interface GraphReady<T> {
  status: typeof STATUS.ready
  data?: T | null
  blob?: Blob
}

export interface GraphFailure {
  status: Exclude<GraphStatus, "ready">
  /** `denied` + `httpStatus` yok: belirteç alınamadı (MSAL kodu). */
  httpStatus?: number
  /** Graph'ın hata kodu. */
  code?: string
  error?: string
  /** Kişisel veri içermeyen kısa neden (Graph kodu, HTTP durumu ya da MSAL kodu). */
  detail?: string
}

export type GraphResult<T = unknown> = GraphReady<T> | GraphFailure

export interface GraphRequestOptions {
  method?: GraphMethod
  /** `GRAPH_BASE` altı yol ya da mutlak adres. */
  path: string
  /** Yalnız SESSİZCE istenir. */
  scopes: string[]
  headers?: Record<string, string>
  /** POST/PATCH gövdesi (JSON'a çevrilir; `contentType` verilirse dize olarak gider). */
  body?: unknown
  contentType?: string
  /** Geçici hatada kaç kez yeniden denensin (varsayılan 0). */
  retry?: number
  /**
   * İstek başına süre sınırı (ms; yok = tarayıcının kendi sınırı, Safari'de dakikayı bulur). Aşılırsa
   * `error` + `detail: "timeout"`; zaman aşımı YENİDEN DENENMEZ (aynı beklemeyi ikiye katlar).
   */
  timeoutMs?: number
  read?: GraphRead
  /** Belirteç hatasını konsola yazma. */
  quiet?: boolean
}

export type MsalInstance = IPublicClientApplication | null | undefined
export type MsalAccount = AccountInfo | null | undefined

// GET ve PATCH aynı gövdeyle tekrarlanınca aynı sonucu verir; POST yalnız kısıtlamada (429):
// 503/504'te sunucu işi yapmış olabilir, tekrar aynı sayfayı iki kez oluşturur.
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
    // Süre sınırı gövdenin okunmasını da kapsar: başlık gelip gövde takılırsa da kesilir.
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
