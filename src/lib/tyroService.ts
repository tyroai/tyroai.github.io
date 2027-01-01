import { gorevliIdToken } from "@/lib/gorevliId"
import { errorCause, httpCause } from "@/lib/errorCause"
import { msalInstance } from "@/lib/msal"
import { suspectSession } from "@/lib/sessionHealth"
import { reportClientError } from "@/lib/clientErrors"
import { shouldRetryRead, waitBeforeRetry } from "@/lib/readRetry"

/**
 * tyro tablolarının görevlisi — tarayıcı tarafı (`api/tyro`, ADR 0016). Katalog, yetki satırım ve
 * taleplerim tarayıcının Dataverse belirteciyle değil görevliden gelir: konsoldaki biri bu
 * tablolara kendi belirteciyle sorgu atamasın. Görevli kişiyi kimlik belgesinden bulur.
 *
 * Hata, eski Dataverse istemcisinin sözleşmesini taşır (`detail` neden kodu; 401'de `code`
 * oturum, 403'te yetki): ekranlar aynı cümleyi ve aynı düğmeyi seçer.
 */

const BASE = "/api/tyro"
// Görevlinin üst sınırı; Dataverse bazen yavaş uyanıyor.
const TIMEOUT_MS = 30_000

export type TyroBody = Record<string, unknown>

export class TyroServiceError extends Error {
  status: number
  code: string | null
  detail: string | null
  constructor(status: number, message: string, code: string | null, detail: string | null) {
    super(message)
    this.status = status
    this.code = code
    this.detail = detail
  }
}

// `dataverse.js` ile aynı kodlar: ekranlar oturum ve yetki hatasını ayırıyor.
export const TYRO_SESSION_EXPIRED = "session-expired"
export const TYRO_FORBIDDEN = "forbidden"

async function send(path: string, init: RequestInit, token: string): Promise<Response> {
  const attempt = () =>
    fetch(`${BASE}/${path}`, {
      ...init,
      headers: { ...(init.headers ?? {}), "X-Tyro-Id": token },
      cache: "no-store",
      signal: AbortSignal.timeout(TIMEOUT_MS),
    })
  const startedAt = Date.now()
  try {
    return await attempt()
  } catch (first) {
    // Okumada anlık kopma bir kez sessizce yeniden denenir (`lib/readRetry`).
    let err = first
    if (shouldRetryRead(init, err, startedAt)) {
      await waitBeforeRetry()
      try {
        return await attempt()
      } catch (second) {
        err = second
      }
    }
    reportClientError({ area: "tyro", kind: "network", op: path.split("?")[0] })
    throw new TyroServiceError(0, "network", null, errorCause("dataverse", err) ?? null)
  }
}

/** Görevliye tek istek; belge süresi dolmuşsa (401) bir kez tazelenip yeniden. */
export async function tyroCall(
  op: string,
  body?: TyroBody,
  opts: { query?: Record<string, string>; obo?: string | null } = {},
): Promise<TyroBody> {
  const qs = opts.query ? `?${new URLSearchParams(opts.query)}` : ""
  const path = `${op}${qs}`
  const extra: Record<string, string> = opts.obo ? { "X-Tyro-Obo": opts.obo } : {}
  const init: RequestInit = body
    ? {
        method: "POST",
        headers: { "Content-Type": "application/json", ...extra },
        body: JSON.stringify(body),
      }
    : { headers: extra }
  const auth = (await gorevliIdToken(false)) ?? ""
  let res = await send(path, init, auth)
  if (res.status === 401) res = await send(path, init, (await gorevliIdToken(true)) ?? "")
  // Tazelenmiş belgeyle de 401: oturum düşmüş olabilir — sınanır, düştüyse her sayfadaki şerit.
  if (res.status === 401) suspectSession(msalInstance).catch(() => {})
  const json = ((await res.json().catch(() => null)) ?? {}) as TyroBody
  if (res.ok) return json
  const status = res.status
  const code =
    status === 401
      ? TYRO_SESSION_EXPIRED
      : status === 403
        ? TYRO_FORBIDDEN
        : ((json.kind as string) ?? null)
  if (status !== 401)
    reportClientError({
      area: "tyro",
      kind: status === 403 ? "denied" : status === 429 ? "busy" : (code ?? "error"),
      op,
      status,
      message: String(json.message ?? json.error ?? "") || null,
    })
  throw new TyroServiceError(
    status,
    `Dataverse ${status}: ${String(json.message ?? json.error ?? "")}`,
    code,
    httpCause("dataverse", status, null) ?? null,
  )
}

/**
 * Yönetici ekranlarının Dataverse isteği, görevliden (`api/tyro` › admin): eski `dvApi` ile aynı
 * imza (`path`, `{ method, body, headers.Prefer }`), aynı dönüş (204'te `null`). Görevli kişinin
 * uygulama yöneticisi olduğunu ve tablonun beyaz listede olduğunu kendisi denetler.
 */
export async function adminDv(
  path: string,
  init: { method?: string; body?: string; headers?: Record<string, string> } = {},
): Promise<TyroBody | null> {
  const out = await tyroCall("admin", {
    method: init.method ?? "GET",
    path,
    ...(init.body !== undefined && { body: JSON.parse(init.body) }),
    ...(init.headers?.Prefer && { prefer: init.headers.Prefer }),
  })
  return out && out.ok === true && Object.keys(out).length === 1 ? null : out
}
