import "@/lib/i18n/tibot"
import { msalInstance } from "@/lib/msal"
import { createSessionCache, onSessionClear } from "@/lib/sessionCache"
import { buckets } from "./tibotModel"
import { setTibotPeek } from "./tibotPeek"

const FLOW_URL =
  import.meta.env.VITE_TIBOT_FLOW_URL ||
  "https://a62d36a4b4f54bd187bea9f8c0d358.6d.environment.api.powerplatform.com/powerautomate/automations/direct/cu/13/workflows/0404f9df31b54b0e8a809633fe459528/triggers/manual/paths/invoke?api-version=1"

export const tibotRequest = { scopes: ["https://service.flow.microsoft.com//User"] }

const TTL = 60 * 60 * 1000

export interface Person {
  name: string
}
export interface TicketRow {
  requestId: string
  subject: string
  status: string
  category?: string | null
  impact?: string | null
  createdAt: string
  updatedAt: string
  nextTargetAt?: string | null
  resolutionTargetAt?: string | null
  completedAt?: string | null
  team?: { id: string; name: string } | null
  member?: { id: string; name: string } | null
  requestedBy?: { id?: string; name: string } | null
  requestedFor?: { id?: string; name: string } | null
  serviceInstance?: { name: string; service?: { name: string } | null } | null
}
export interface Bucket {
  totalCount: number
  nodes: TicketRow[]
  pageInfo?: { hasNextPage: boolean; endCursor: string | null }
}
export type SourceKey = "by" | "for" | "assigned" | "team"
export interface TicketList {
  person: { id: number; name: string } | null
  teams?: string[]
  by?: Bucket
  for?: Bucket
  assigned?: Bucket
  team?: Bucket
}
export interface TicketNote {
  id: string
  text: string
  createdAt: string
  internal: boolean
  person?: Person | null
}
export interface TicketDetail {
  staff: boolean
  request: TicketRow
  notes: TicketNote[]
}

export type TibotErrorKind = "denied" | "notFound" | "error"
export class TibotError extends Error {
  kind: TibotErrorKind
  constructor(kind: TibotErrorKind, detail?: string) {
    super(detail || kind)
    this.kind = kind
  }
}

async function token(): Promise<string> {
  const account = msalInstance.getActiveAccount() ?? msalInstance.getAllAccounts()[0]
  if (!account) throw new TibotError("denied", "no account")
  try {
    return (await msalInstance.acquireTokenSilent({ ...tibotRequest, account })).accessToken
  } catch (err) {
    throw new TibotError("denied", (err as { errorCode?: string })?.errorCode ?? "token")
  }
}

const TIMEOUT_MS = 45_000

async function call<T>(body: Record<string, unknown>): Promise<T> {
  const auth = await token()
  let res: Response
  try {
    res = await fetch(FLOW_URL, {
      method: "POST",
      headers: { Authorization: `Bearer ${auth}`, "Content-Type": "application/json" },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    })
  } catch (err) {
    throw new TibotError("error", (err as Error)?.name ?? "network")
  }
  if (res.status === 401 || res.status === 403) throw new TibotError("denied", `HTTP ${res.status}`)
  if (res.status === 404) throw new TibotError("notFound")
  if (!res.ok) throw new TibotError("error", `HTTP ${res.status}`)
  return (await res.json()) as T
}

function peekOf(list: TicketList) {
  const views = Object.fromEntries(buckets(list).map((v) => [v.id, v]))
  return {
    assigned: views.assigned.count,
    late: views.assigned.overdue,
    waiting: views.mine.count,
    needsMe: views.mine.items.filter((r) => r.status === "waiting_for_customer").length,
  }
}

const lists = createSessionCache<string, TicketList>({
  ttlMs: TTL,
  maxEntries: 1,
  name: "tibotList",
})
const details = createSessionCache<string, TicketDetail>({
  ttlMs: TTL,
  maxEntries: 30,
  name: "tibotDetail",
})

const who = (): string =>
  (msalInstance.getActiveAccount() ?? msalInstance.getAllAccounts()[0])?.homeAccountId ?? "-"

export const peekTickets = (): TicketList | undefined => lists.get(who(), { stale: true })
export const ticketsFresh = (): boolean => lists.has(who())

export function loadTickets({ force = false } = {}): Promise<TicketList> {
  const key = who()
  const hit = force ? undefined : lists.get(key)
  if (hit) return Promise.resolve(hit)
  const failed = force ? undefined : lists.failure(key)
  if (failed) return Promise.reject(failed.value)
  return lists.dedupe(key, async (commit) => {
    let value: TicketList
    try {
      value = await call<TicketList>({ op: "list" })
    } catch (err) {
      lists.fail(key, err)
      throw err
    }
    if (commit(value)) setTibotPeek(value.person ? peekOf(value) : null)
    return value
  })
}

export async function loadMorePage(key: SourceKey, after: string): Promise<Bucket> {
  const { page } = await call<{ page: Bucket | null }>({ op: "more", bucket: key, after })
  if (!page) throw new TibotError("error", "empty page")
  return page
}

export interface TibotYear {
  closed: number
  assigned: number
  opened: number
  openedClosed: number
  teamClosed?: number
  teamAssigned?: number
}
const years = createSessionCache<string, TibotYear>({
  ttlMs: TTL,
  maxEntries: 6,
  name: "tibotYear",
})

export const peekYear = (year: number | null): TibotYear | undefined =>
  years.get(String(year ?? "all"), { stale: true })

export function loadYear(year: number | null): Promise<TibotYear> {
  const key = String(year ?? "all")
  const hit = years.get(key)
  if (hit) return Promise.resolve(hit)
  return years.dedupe(key, async (commit) => {
    const value = await call<TibotYear>({ op: "year", ...(year ? { year } : {}) })
    commit(value)
    return value
  })
}

export const peekTicket = (id: string): TicketDetail | undefined => details.get(id, { stale: true })

export function loadTicket(id: string, { force = false } = {}): Promise<TicketDetail> {
  const key = String(id)
  const hit = force ? undefined : details.get(key)
  if (hit) return Promise.resolve(hit)
  return details.dedupe(key, async (commit) => {
    const value = await call<TicketDetail>({ op: "detail", id: key })
    commit(value)
    return value
  })
}

export function forgetTickets(): void {
  lists.delete(who())
  details.clear()
  years.clear()
}

onSessionClear(() => setTibotPeek(null), "tibotPeek")

const refreshers = new Set<() => Promise<unknown>>()

export function onTicketsRefresh(fn: () => Promise<unknown>): () => void {
  refreshers.add(fn)
  return () => {
    refreshers.delete(fn)
  }
}

export function refreshTickets(): Promise<void> {
  forgetTickets()
  return Promise.all([...refreshers].map((fn) => fn())).then(() => undefined)
}
