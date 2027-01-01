import { msalInstance, OBO_SCOPE } from "@/lib/msal"
import { LEAVE_SERVICE, leaveServiceFor } from "@/lib/leaveServicePolicy"
import { onSessionClear } from "@/lib/sessionCache"
import { flowOutcomes } from "@/lib/selfServiceLeaveFlow"
import { SelfServiceError } from "@/lib/selfServiceError"
import { toWorker } from "@/lib/selfServiceModel"
import { flushAuthFailure, rememberAuthFailure } from "@/lib/authFailureLog"
import { gorevliIdToken, idTokenFailure } from "@/lib/gorevliId"
import { reportClientError } from "@/lib/clientErrors"
import { watchSlow } from "@/lib/slowRequests"
import { shouldRetryRead, waitBeforeRetry } from "@/lib/readRetry"


const BASE = "/api/selfservice"
const TIMEOUT_MS = 45_000

type Account = { username?: string } | null | undefined

const adminCache = new Map<string, Promise<boolean>>()
onSessionClear(function clearLeaveServiceAdmin() {
  adminCache.clear()
})

export async function leaveServiceAllowed(account: Account): Promise<boolean> {
  const upn = account?.username?.trim().toLowerCase()
  if (!upn) return false
  if (LEAVE_SERVICE.audience !== "appAdmins") return leaveServiceFor(upn)
  let admin = adminCache.get(upn)
  if (!admin) {
    admin = import("@/lib/authorizations")
      .then((m) => m.fetchMyAuthorization())
      .then((row: { isAdmin?: boolean } | null) => row?.isAdmin === true)
      .catch(() => false)
    adminCache.set(upn, admin)
  }
  return leaveServiceFor(upn, await admin)
}
type Failure = { kind: "denied" | "error"; code: string }
type ServiceBody = {
  error?: string
  kind?: string
  code?: string | null
  message?: string
  reason?: string
  retryAfter?: number
  worker?: { row: Record<string, unknown>; alias: string } | null
  balance?: unknown[] | null
  leaves?: unknown
  expenses?: unknown
  expenseHeaders?: unknown
  advances?: unknown
  delegations?: unknown
  flows?: unknown[]
  failed?: Record<string, Failure>
}

export type LeaveServiceKind =
  | "unavailable"
  | "denied"
  | "rejected"
  | "bad"
  | "auth"
  | "busy"
  | "network"
  | "noWorker"
  | "unknown"
  | "error"

export class LeaveServiceError extends Error {
  kind: LeaveServiceKind
  code: string | null
  retryAfterMs: number | null
  constructor(
    kind: LeaveServiceKind,
    message: string,
    code: string | null = null,
    retryAfterMs: number | null = null,
  ) {
    super(message)
    this.kind = kind
    this.code = code
    this.retryAfterMs = retryAfterMs
  }
}

export function retryAfterMsOf(body: ServiceBody | null, header: string | null): number | null {
  const s = Number(body?.retryAfter ?? header)
  return Number.isFinite(s) && s > 0 ? Math.min(60, Math.ceil(s)) * 1000 : null
}

async function idToken(force: boolean, op: string): Promise<string> {
  const token = await gorevliIdToken(force)
  if (token) return token
  if (idTokenFailure() !== "no_account") rememberAuthFailure(op, idTokenFailure())
  throw new LeaveServiceError("auth", "auth")
}

function unavailable(status: number, body: ServiceBody | null) {
  if (status === 403 && body?.error === "not-pilot") return true
  if (status === 503 && body?.error === "not-configured") return true
  return status === 404 && body?.error !== "no-worker"
}

const opOf = (path: string) => path.split("?")[0]

const KIND: Record<number, LeaveServiceKind> = { 400: "bad", 401: "auth", 429: "busy" }

let noWorkerReported = false

export async function call(
  path: string,
  init: RequestInit = {},
): Promise<{ status: number; body: ServiceBody }> {
  const attempt = (token: string) =>
    watchSlow(
      fetch(`${BASE}/${path}`, {
        ...init,
        headers: { ...(init.headers ?? {}), "X-Tyro-Id": token },
        cache: "no-store",
        signal: AbortSignal.timeout(TIMEOUT_MS),
      }),
    )
  const send = async (token: string) => {
    const startedAt = Date.now()
    try {
      return await attempt(token)
    } catch (first) {
      let err = first
      if (shouldRetryRead(init, err, startedAt)) {
        await waitBeforeRetry()
        try {
          return await attempt(token)
        } catch (second) {
          err = second
        }
      }
      const timeout = (err as Error | null)?.name === "TimeoutError"
      reportClientError({
        area: "selfservice",
        kind: timeout ? "timeout" : "network",
        op: opOf(path),
      })
      throw new LeaveServiceError("network", "network")
    }
  }
  let res = await send(await idToken(false, opOf(path)))
  if (res.status === 401) res = await send(await idToken(true, opOf(path)))
  if (!(res.headers.get("content-type") ?? "").includes("application/json"))
    throw new LeaveServiceError("unavailable", "unavailable")
  const body = ((await res.json().catch(() => null)) ?? {}) as ServiceBody
  if (res.ok) {
    flushAuthFailure()
    return { status: res.status, body }
  }
  if (unavailable(res.status, body)) throw new LeaveServiceError("unavailable", "unavailable")
  if (res.status === 404 && body.error === "no-worker") {
    if (!noWorkerReported)
      reportClientError({
        area: "selfservice",
        kind: "noWorker",
        op: opOf(path),
        status: 404,
        message: "no-worker",
      })
    noWorkerReported = true
    throw new LeaveServiceError("noWorker", "no-worker", "HTTP 404 · no-worker")
  }
  const kind: LeaveServiceKind =
    body.error === "erp"
      ? ((body.kind as LeaveServiceKind) ?? "error")
      : (KIND[res.status] ?? "error")
  const code = [`HTTP ${res.status}`, body.code, body.reason].filter(Boolean).join(" · ")
  const wait = res.status === 429 ? retryAfterMsOf(body, res.headers.get("Retry-After")) : null
  if (kind === "auth") rememberAuthFailure(opOf(path), code)
  else
    reportClientError({
      area: "selfservice",
      kind,
      op: opOf(path),
      status: res.status,
      message: body.message || code,
    })
  throw new LeaveServiceError(kind, body.message || code, code, wait)
}

export type ServiceSection =
  "balance" | "leaves" | "expenses" | "expenseHeaders" | "advances" | "delegations"

export type LeaveServiceRead =
  | { ok: false; error: SelfServiceError }
  | {
      ok: true
      worker: ReturnType<typeof toWorker> | null
      section: (name: ServiceSection) => Promise<unknown>
      flows: () => Map<number, string>
    }

export async function readLeaveService(
  account: Account,
  params: Record<string, string>,
): Promise<LeaveServiceRead | null> {
  if (!(await leaveServiceAllowed(account))) return null
  let body: ServiceBody
  try {
    body = (await call(`leaves?${new URLSearchParams(params)}`)).body
  } catch (err) {
    const e = err as LeaveServiceError
    if (e.kind === "unavailable") return null
    const kind = e.kind === "denied" ? "denied" : "error"
    return { ok: false, error: new SelfServiceError(kind, `görevli · ${e.code ?? e.kind}`) }
  }
  const worker = body.worker ? toWorker(body.worker.row, body.worker.alias) : null
  return {
    ok: true,
    worker,
    section: (name) => {
      const failed = body.failed?.[name]
      if (failed) {
        reportClientError({
          area: "selfservice",
          kind: failed.kind,
          op: `leaves › ${name}`,
          message: failed.code,
        })
        return Promise.reject(new SelfServiceError(failed.kind, `görevli · ${failed.code}`))
      }
      return Promise.resolve(body[name] ?? null)
    },
    flows: () => flowOutcomes(body.flows ?? []) as Map<number, string>,
  }
}

export async function readRecordService(kind: string, key: string) {
  const { body } = await call(`record?${new URLSearchParams({ kind, key })}`)
  return { body, flows: flowOutcomes(body.flows ?? []) as Map<number, string> }
}

export async function serviceAllowedNow(): Promise<boolean> {
  const account = msalInstance.getActiveAccount() ?? msalInstance.getAllAccounts()[0]
  return Boolean(account) && (await leaveServiceAllowed(account as Account))
}

export async function readEmploymentService(): Promise<unknown[] | null> {
  if (!(await serviceAllowedNow())) return null
  try {
    const body = (await call("employment")).body as { rows?: unknown[] }
    return body.rows ?? []
  } catch (err) {
    if ((err as LeaveServiceError).kind === "unavailable") return null
    throw err
  }
}

export type TeamServiceBody = {
  status: "ready" | "empty"
  members: Record<string, { alias: string | null; personnel: string | null; relation: string }>
  balanceRows: unknown[]
  leaveRows: unknown[]
  flows: unknown[]
  failed: string[]
  errors: Record<string, string>
}

export async function readTeamService(): Promise<TeamServiceBody | null> {
  if (!(await serviceAllowedNow())) return null
  const obo = await oboAssertion()
  if (!obo) return null
  try {
    const res = await call("team", { headers: { "X-Tyro-Obo": obo } })
    return res.body as unknown as TeamServiceBody
  } catch (err) {
    const e = err as LeaveServiceError
    if (e.kind === "unavailable") return null
    const kind = e.kind === "denied" ? "denied" : "error"
    throw new SelfServiceError(kind, `görevli · ${e.code ?? e.kind}`)
  }
}

export async function createAdvance(input: {
  date: string
  amount: number
  currency: string
  purpose: string
  destination: string
  company: string
  payment: number
  undocumented: number
}): Promise<{ number: string | null }> {
  const obo = await oboAssertion()
  const res = await call("advance", {
    method: "POST",
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      ...(obo ? { "X-Tyro-Obo": obo } : {}),
    },
    body: JSON.stringify(input),
  })
  return { number: (res.body as { number?: string | null }).number ?? null }
}

export async function oboAssertion(): Promise<string | null> {
  const account = msalInstance.getActiveAccount() ?? msalInstance.getAllAccounts()[0]
  if (!account) return null
  try {
    const out = await msalInstance.acquireTokenSilent({ scopes: [OBO_SCOPE], account })
    return out.accessToken || null
  } catch {
    return null
  }
}

export async function createLeave(input: {
  type: string
  start: string
  end: string
  half?: string
}) {
  const obo = await oboAssertion()
  await call("leave", {
    method: "POST",
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      ...(obo ? { "X-Tyro-Obo": obo } : {}),
    },
    body: JSON.stringify(input),
  })
}
