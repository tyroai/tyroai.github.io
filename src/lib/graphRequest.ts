import { reportGraphFailure } from "@/lib/clientErrors"
import { kindOfStatus, kindOfSuccess, recordGraphOutcome } from "@/lib/serviceHealth"
import type { AccountInfo, IPublicClientApplication } from "@azure/msal-browser"
import { ensureMsalInitialized } from "@/lib/msal"
import { isConsentMissing, isInteractionRequired } from "@/lib/sessionExpiry"
import { errorCause, httpCause } from "@/lib/errorCause"
import { loopTripped } from "@/lib/loopGuard"
import { suspectSession } from "@/lib/sessionHealth"
import type { CauseCode, ThrownLike } from "@/lib/errorCause"


export const GRAPH_BASE = "https://graph.microsoft.com/v1.0"
const GRAPH_ORIGIN = "https://graph.microsoft.com"

export const STATUS = {
  ready: "ready",
  denied: "denied",
  error: "error",
  unauthenticated: "unauthenticated",
} as const

export type GraphStatus = (typeof STATUS)[keyof typeof STATUS]
export type GraphMethod = "GET" | "POST" | "PATCH" | "DELETE"
export type GraphRead = "json" | "jsonOrNull" | "null" | "none" | "blob" | "arrayBuffer"

export interface GraphReady<T> {
  status: typeof STATUS.ready
  data?: T | null
  blob?: Blob
}

export type GraphFailure =
  | { status: typeof STATUS.unauthenticated }
  | { status: typeof STATUS.denied; error: string; detail: CauseCode; httpStatus?: undefined }
  | { status: typeof STATUS.denied; httpStatus: number; code: string; detail: CauseCode }
  | {
      status: typeof STATUS.error
      error: string
      detail: CauseCode
      httpStatus?: number
      code?: string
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
  expect?: number[]
}

export type MsalInstance = IPublicClientApplication | null | undefined
export type MsalAccount = AccountInfo | null | undefined

type RetryPolicy = { statuses: Set<number>; network: boolean }

export const tokenDenied = (r: { status: string; httpStatus?: number }): boolean =>
  r.status === STATUS.denied && !r.httpStatus

export const CONSENT_CODES = /interaction_required|consent_required|login_required|invalid_grant/

const TRANSIENT = new Set([429, 502, 503, 504])
const ONLY_THROTTLE = new Set([429])
const RETRY_CAP_MS = 8000

const RETRY_ON: Record<GraphMethod, RetryPolicy> = {
  GET: { statuses: TRANSIENT, network: true },
  PATCH: { statuses: TRANSIENT, network: true },
  POST: { statuses: ONLY_THROTTLE, network: false },
  DELETE: { statuses: ONLY_THROTTLE, network: false },
}

async function readGraphError(res: Response): Promise<{ code: string; message: string }> {
  try {
    const j = (await res.json()) as { error?: { code?: string; message?: string } } | null
    return { code: j?.error?.code ?? "", message: j?.error?.message ?? "" }
  } catch {
    return { code: "", message: "" }
  }
}

function retryDelayMs(res: Response | null, attempt: number): number {
  const header = Number(res?.headers?.get?.("Retry-After"))
  const base = Number.isFinite(header) && header > 0 ? header * 1000 : 1000 * 2 ** attempt
  return Math.min(base + Math.random() * 250, RETRY_CAP_MS)
}

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms))

function tokenFail(error: unknown, scopes: string[], quiet?: boolean): GraphFailure {
  const err = error as ThrownLike | null | undefined
  const code = (err?.errorCode ?? err?.name ?? "interaction_required") as string
  if (!quiet) {
    console.warn(
      `[graph] silent token for ${scopes.join(", ")} failed: ${code}`,
      err?.message ?? "",
    )
  }
  return { status: STATUS.denied, error: code, detail: errorCause("graph", err, scopes) }
}

const netFail = (err: unknown): GraphFailure => ({
  status: STATUS.error,
  error: ((err as ThrownLike | null | undefined)?.message ?? "network") as string,
  detail: errorCause("graph", err),
})

const timeoutFail = (): GraphFailure => ({
  status: STATUS.error,
  error: "timeout",
  detail: errorCause("graph", { name: "TimeoutError" }),
})

async function httpFail(res: Response, scopes: string[]): Promise<GraphFailure> {
  const { code, message } = await readGraphError(res)
  const denied = res.status === 401 || res.status === 403
  const detail = httpCause("graph", res.status, { error: { code, message } }, scopes)
  if (denied) return { status: STATUS.denied, httpStatus: res.status, code, detail }
  return { status: STATUS.error, httpStatus: res.status, code, error: message, detail }
}

async function readBody(res: Response, read: GraphRead): Promise<GraphResult> {
  switch (read) {
    case "none":
      return { status: STATUS.ready }
    case "null":
      return { status: STATUS.ready, data: null }
    case "jsonOrNull":
      if (res.status === 204) return { status: STATUS.ready, data: null }
      try {
        return { status: STATUS.ready, data: await res.json() }
      } catch {
        return { status: STATUS.ready, data: null }
      }
    case "blob":
      try {
        return { status: STATUS.ready, blob: await res.blob() }
      } catch {
        return { status: STATUS.error, error: "read", detail: "Graph · read" }
      }
    case "arrayBuffer":
      try {
        return { status: STATUS.ready, data: await res.arrayBuffer() }
      } catch (err) {
        return netFail(err)
      }
    default:
      try {
        return { status: STATUS.ready, data: await res.json() }
      } catch {
        return { status: STATUS.error, error: "parse", detail: "Graph · parse" }
      }
  }
}

function requestInit(
  method: GraphMethod,
  token: string,
  headers: Record<string, string>,
  body: unknown,
  contentType?: string,
): RequestInit {
  if (method === "GET") return { headers: { Authorization: `Bearer ${token}`, ...headers } }
  if (method === "DELETE")
    return { method, headers: { Authorization: `Bearer ${token}`, ...headers } }
  const type = contentType ?? "application/json"
  return {
    method,
    headers: { Authorization: `Bearer ${token}`, "Content-Type": type, ...headers },
    body: contentType ? String(body) : JSON.stringify(body),
  }
}

type Gate = <R>(run: () => Promise<R>) => Promise<R>

function createGate(slots: number, onIdle?: () => void, leaseMs = 15_000): Gate {
  let active = 0
  const queue: (() => void)[] = []
  const handOver = () => {
    const next = queue.shift()
    if (next) next()
    else if ((active -= 1) === 0) onIdle?.()
  }
  return async (run) => {
    if (active < slots) active += 1
    else await new Promise<void>((resolve) => queue.push(resolve))
    let held = true
    const free = () => {
      if (!held) return
      held = false
      handOver()
    }
    const lease = setTimeout(free, leaseMs)
    try {
      return await run()
    } finally {
      clearTimeout(lease)
      free()
    }
  }
}

const MAILBOX =
  /\/(me|users\/[^/?]+)\/(messages|mailFolders|events|calendar|calendars|calendarView|calendarGroups|contacts|contactFolders|mailboxSettings|outlook|inferenceClassification|findMeetingTimes|sendMail)\b/
const MAILBOX_SLOTS = 4
export const TODO = /\/(me|users\/[^/?]+)\/todo\b/
const TODO_SLOTS = 2
export const TODO_READ_TIMEOUT_MS = 8_000
export const MAILBOX_READ_TIMEOUT_MS = 45_000
const gates = new Map<string, Gate>()

function gateFor(url: string): Gate | null {
  const todo = TODO.exec(url)
  const owner = (todo ?? MAILBOX.exec(url))?.[1].toLowerCase()
  if (!owner) return null
  const key = `${todo ? "todo" : "mail"}:${owner}`
  let gate = gates.get(key)
  if (!gate) {
    gate = createGate(todo ? TODO_SLOTS : MAILBOX_SLOTS, () => gates.delete(key))
    gates.set(key, gate)
  }
  return gate
}

let writeEpoch = 0
const inflightReads = new Map<string, { epoch: number; job: Promise<GraphResult<unknown>> }>()

function readKey(account: MsalAccount, opts: GraphRequestOptions): string | null {
  if ((opts.method ?? "GET") !== "GET" || (opts.read ?? "json") !== "json" || !account) return null
  const { path, scopes, headers, retry, timeoutMs } = opts
  return JSON.stringify([account.homeAccountId, path, scopes, headers ?? {}, retry ?? 0, timeoutMs])
}

function copyOf<T>(res: GraphResult<T>): GraphResult<T> {
  try {
    return structuredClone(res)
  } catch {
    return res
  }
}

export async function graphRequest<T = unknown>(
  instance: MsalInstance,
  account: MsalAccount,
  opts: GraphRequestOptions,
): Promise<GraphResult<T>> {
  const key = readKey(account, opts)
  if (!key) {
    if ((opts.method ?? "GET") === "GET") return sendRequest<T>(instance, account, opts)
    writeEpoch += 1
    try {
      return await sendRequest<T>(instance, account, opts)
    } finally {
      writeEpoch += 1
    }
  }
  const flying = inflightReads.get(key)
  if (flying && flying.epoch === writeEpoch) return copyOf((await flying.job) as GraphResult<T>)
  const job = sendRequest<T>(instance, account, opts) as Promise<GraphResult<unknown>>
  const entry = { epoch: writeEpoch, job }
  inflightReads.set(key, entry)
  try {
    return (await job) as GraphResult<T>
  } finally {
    if (inflightReads.get(key) === entry) inflightReads.delete(key)
  }
}

export const graphWriteEpoch = (): number => writeEpoch

async function sendRequest<T>(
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
  } = opts
  const plainRead = method === "GET" && opts.timeoutMs == null && read === "json"
  const todoRead = plainRead && TODO.test(path)
  const mailRead = plainRead && !todoRead && MAILBOX.test(path)
  const timeoutMs = todoRead
    ? TODO_READ_TIMEOUT_MS
    : mailRead
      ? MAILBOX_READ_TIMEOUT_MS
      : opts.timeoutMs
  let timeoutsLeft = todoRead || mailRead ? 1 : 0
  let throttlesLeft = todoRead || mailRead ? 1 : 0
  if (!instance || !account) return { status: STATUS.unauthenticated }
  if (/^https?:/i.test(path) && !path.startsWith(`${GRAPH_ORIGIN}/`))
    return { status: STATUS.error, error: "foreignUrl", detail: "Graph · foreign URL" }
  if (loopTripped(method, path, body))
    return {
      status: STATUS.error,
      error: "loopGuard",
      code: "loopGuard",
      httpStatus: 429,
      detail: httpCause("graph", 429, null),
    }

  let token: string
  try {
    await ensureMsalInitialized()
    const resp = await instance.acquireTokenSilent({ scopes, account })
    token = resp.accessToken
  } catch (err) {
    if (isInteractionRequired(err) && !isConsentMissing(err))
      suspectSession(instance, Date.now(), undefined, null, scopes).catch(() => {})
    return tokenFail(err, scopes, quiet)
  }

  const url = /^https?:/i.test(path) ? path : `${GRAPH_BASE}${path}`
  const policy = RETRY_ON[method] ?? RETRY_ON.POST
  for (let attempt = 0; ; attempt += 1) {
    const exchange = async (): Promise<{ result: GraphResult<T> } | { again: Response }> => {
      const ctl = timeoutMs ? new AbortController() : null
      let timedOut = false
      const timer = ctl
        ? setTimeout(() => {
            timedOut = true
            ctl.abort()
          }, timeoutMs)
        : undefined
      const started = Date.now()
      try {
        const init = requestInit(method, token, headers, body, contentType)
        const res = await fetch(url, ctl ? { ...init, signal: ctl.signal } : init)
        if (res.ok || (method === "DELETE" && res.status === 404)) {
          const result = (await readBody(res, read)) as GraphResult<T>
          recordGraphOutcome(url, timedOut ? "timeout" : kindOfSuccess(Date.now() - started))
          return { result: timedOut ? timeoutFail() : result }
        }
        recordGraphOutcome(url, kindOfStatus(res.status))
        if (attempt < retry && policy.statuses.has(res.status)) return { again: res }
        if (res.status === 429 && throttlesLeft > 0) {
          throttlesLeft -= 1
          return { again: res }
        }
        if (res.status === 401) suspectSession(instance).catch(() => {})
        const failed = await httpFail(res, scopes)
        if (!opts.expect?.includes(res.status))
          reportGraphFailure(method, url, res.status, "code" in failed ? failed.code : undefined)
        return { result: failed }
      } catch (err) {
        if (timedOut) {
          recordGraphOutcome(url, "timeout")
          return { result: timeoutFail() }
        }
        if (typeof navigator === "undefined" || navigator.onLine !== false)
          recordGraphOutcome(url, "server")
        throw err
      } finally {
        if (timer) clearTimeout(timer)
      }
    }
    let out: { result: GraphResult<T> } | { again: Response }
    try {
      const gate = gateFor(url)
      out = await (gate ? gate(exchange) : exchange())
    } catch (err) {
      if (policy.network && attempt < retry) {
        await wait(retryDelayMs(null, attempt))
        continue
      }
      return netFail(err)
    }
    if ("result" in out) {
      if (
        out.result.status === STATUS.error &&
        out.result.error === "timeout" &&
        timeoutsLeft > 0
      ) {
        timeoutsLeft -= 1
        continue
      }
      return out.result
    }
    await wait(retryDelayMs(out.again, attempt))
  }
}
