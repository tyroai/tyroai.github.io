import type { Translate } from "@/lib/translate"

type CauseTextModule = typeof import("@/lib/causeText")

export const SERVICES = Object.freeze({
  graph: "Graph",
  dataverse: "Dataverse",
  erp: "ERP",
  copilot: "Copilot",
  web: "Web",
})

export type ServiceId = keyof typeof SERVICES

export type CauseCode = string

export type Scopes = readonly unknown[] | null | undefined

export interface ServiceError {
  code?: unknown
  message?: string | { value?: string } | null
}

export interface ErrorBody {
  error?: ServiceError | string | null
  error_description?: string
}

export interface ErpErrorBody {
  error?: { code?: string; message?: string } | null
}

export interface ThrownLike {
  name?: unknown
  message?: unknown
  detail?: unknown
  errorCode?: unknown
  errorMessage?: unknown
  subError?: unknown
}

export interface ResultLike {
  status?: string
  detail?: string
  httpStatus?: number
  code?: string
  error?: string
}

const thrown = (err: unknown) => err as ThrownLike | null | undefined

export const ENTITY = /\b([A-Z][A-Za-z0-9]{2,}Entity)\b/
export const PRIVILEGE = /\b(prv[A-Za-z0-9_]+)\b/
const AADSTS = /AADSTS\d+/
const SAFE_CODE = /^[\w.-]{1,64}$/
const SCOPE = /^[A-Za-z][A-Za-z0-9]*(\.[A-Za-z0-9]+)+$/
const NETWORK = /failed to fetch|networkerror|load failed|network request failed|network error/i

export function shortMessage(message: unknown): string {
  return String(message ?? "")
    .replace(/https?:\/\/\S+/gi, "…")
    .replace(/\beyJ[\w-]{8,}(\.[\w-]+){0,2}/g, "…")
    .replace(/[\w.+-]+@[\w-]+(\.[\w-]+)+/g, "…")
    .replace(/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/gi, "…")
    .replace(/'[^']*'|"[^"]*"/g, "'…'")
    .replace(/[A-Za-z0-9+/_=-]{48,}/g, "…")
    .replace(/\d{5,}/g, "…")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 140)
}

const offline = () => globalThis.navigator?.onLine === false

function scopePart(scopes: Scopes): string | null {
  const names = (scopes ?? [])
    .filter((s): s is string => typeof s === "string" && SCOPE.test(s))
    .slice(0, 4)
  return names.length ? `scope ${names.join(",")}` : null
}

function join(parts: unknown[]): CauseCode {
  const seen = new Set<string>()
  const out: string[] = []
  for (const part of parts) {
    const text = String(part ?? "").trim()
    if (!text || seen.has(text.toLowerCase())) continue
    seen.add(text.toLowerCase())
    out.push(text)
  }
  return out.join(" · ").slice(0, 220)
}

export function httpCause(
  service: ServiceId,
  status: number | null | undefined,
  body: ErrorBody | null | undefined,
  scopes?: Scopes,
): CauseCode {
  const err = body?.error
  const obj = typeof err === "object" ? err : null
  const msg = obj?.message
  const raw =
    (typeof msg === "object" ? msg?.value : undefined) ?? msg ?? body?.error_description ?? err
  const message = typeof raw === "string" ? raw : ""
  const code = typeof obj?.code === "string" && SAFE_CODE.test(obj.code) ? obj.code : ""
  const denied = status === 401 || status === 403
  const short = shortMessage(message)
  return join([
    SERVICES[service],
    status ? `HTTP ${status}` : null,
    code,
    PRIVILEGE.exec(message)?.[1],
    denied ? scopePart(scopes) : null,
    ENTITY.exec(message)?.[1],
    short === code ? null : short,
  ])
}

export function errorCause(service: ServiceId, error: unknown, scopes?: Scopes): CauseCode {
  const err = thrown(error)
  if (typeof err?.detail === "string" && err.detail) return err.detail
  const name = String(err?.name ?? "")
  const message = String(err?.message ?? "")
  const head = SERVICES[service]
  if (name === "AbortError" || name === "TimeoutError") return join([head, "timeout"])
  if (err?.errorCode) {
    const text = [err.errorMessage, err.subError, message].filter(Boolean).join(" ")
    const sub = typeof err.subError === "string" && SAFE_CODE.test(err.subError) ? err.subError : ""
    return join([head, err.errorCode, sub, AADSTS.exec(text)?.[0], scopePart(scopes)])
  }
  if (NETWORK.test(message)) {
    return join([head, offline() ? "offline" : "network", shortMessage(message)])
  }
  const status = /(?:status|HTTP)\s*:?\s*(\d{3})\b/i.exec(message)?.[1]
  return join([head, status ? `HTTP ${status}` : shortMessage(message)])
}

export const networkCause = (service: ServiceId, message: unknown = ""): CauseCode =>
  join([SERVICES[service], offline() ? "offline" : "network", shortMessage(message)])


export function erpAuthCause(error: unknown): CauseCode {
  const err = thrown(error)
  const text = [err?.errorMessage, err?.subError, err?.message].filter(Boolean).join(" ")
  const parts = [err?.errorCode, AADSTS.exec(text)?.[0]].filter(Boolean)
  return [...new Set(parts)].join(" · ") || "unknown"
}

export function erpDeniedCause(status: number, body: ErpErrorBody | null | undefined): CauseCode {
  const code = body?.error?.code
  const privilege = PRIVILEGE.exec(body?.error?.message ?? "")?.[1]
  return [`HTTP ${status}`, code, privilege].filter(Boolean).join(" · ")
}

export function erpErrorCause(status: number, body: ErpErrorBody | null | undefined): CauseCode {
  const message = body?.error?.message ?? ""
  return [`HTTP ${status}`, body?.error?.code, ENTITY.exec(message)?.[1], shortMessage(message)]
    .filter(Boolean)
    .join(" · ")
}

export function resultCause(res: ResultLike | null | undefined, where = ""): CauseCode {
  if (!res) return ""
  if (res.detail) return [res.detail, where].filter(Boolean).join(" · ")
  const head = res.httpStatus
    ? `HTTP ${res.httpStatus}`
    : shortMessage(res.error) || res.status || ""
  const code = res.httpStatus && res.code ? ` · ${res.code}` : ""
  return `Graph · ${head}${code}${where ? ` · ${where}` : ""}`
}


export function loadCauseText(waitMs?: number): Promise<CauseTextModule> {
  const load = import("@/lib/causeText")
  if (!waitMs) return load
  return Promise.race([load, new Promise<never>((_, reject) => setTimeout(reject, waitMs))])
}

export async function causeNoteLazy(
  t: Translate,
  service: ServiceId,
  err: unknown,
  scopes?: Scopes,
): Promise<string | undefined> {
  try {
    const { causeNote } = await loadCauseText()
    return causeNote(t, service, err, scopes)
  } catch {
    const code = errorCause(service, err, scopes)
    return code.includes(" · ") ? `${t("cause.code")} ${code}` : undefined
  }
}
