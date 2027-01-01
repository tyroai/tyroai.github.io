
export const ACTIVE_WINDOW_MS = 3 * 60_000
export const SESSION_GAP_MS = 30 * 60_000

export type LoginKind = "new" | "cached"
export type EndReason = "closed" | "logout"

export interface SessionState {
  key: string
  startedAt: number
  lastTick: number
  lastActivity: number
  activeMs: number
  visibleMs: number
  pageviews: number
  entry: string
  page: string
  pages: Record<string, number>
  login: LoginKind
  pings: number
  owner: string
  tabs: string[]
  sentAt: number
}

export interface Presence {
  visible: boolean
  focused: boolean
}

export interface SessionPayload {
  key: string
  app: string
  startedAt: string
  active: number
  visible: number
  pageviews: number
  entry: string
  last: string
  pages: Record<string, number>
  login: LoginKind
  pings: number
  end?: EndReason
}

export function newSession(
  key: string,
  now: number,
  page: string,
  login: LoginKind,
  owner = "",
  tab = "",
): SessionState {
  return {
    key,
    startedAt: now,
    lastTick: now,
    lastActivity: now,
    activeMs: 0,
    visibleMs: 0,
    pageviews: 1,
    entry: page,
    page,
    pages: {},
    login,
    pings: 0,
    owner,
    tabs: tab ? [tab] : [],
    sentAt: 0,
  }
}

const span = (from: number, until: number, now: number) => Math.max(0, Math.min(now, until) - from)

export function advance(s: SessionState, now: number, was: Presence): SessionState {
  if (now <= s.lastTick) return s
  if (!was.visible) return { ...s, lastTick: now }
  const visibleMs = span(s.lastTick, s.lastActivity + SESSION_GAP_MS, now)
  const activeMs = was.focused ? span(s.lastTick, s.lastActivity + ACTIVE_WINDOW_MS, now) : 0
  return {
    ...s,
    lastTick: now,
    visibleMs: s.visibleMs + visibleMs,
    activeMs: s.activeMs + activeMs,
    pages: activeMs ? { ...s.pages, [s.page]: (s.pages[s.page] ?? 0) + activeMs } : s.pages,
  }
}

export function touch(s: SessionState, now: number, was: Presence): SessionState {
  return { ...advance(s, now, was), lastActivity: Math.max(s.lastActivity, now) }
}

export function visit(s: SessionState, now: number, page: string, was: Presence): SessionState {
  const next = touch(s, now, was)
  return page === s.page ? next : { ...next, page, pageviews: next.pageviews + 1 }
}

const HIDDEN: Presence = { visible: false, focused: false }

export function show(
  s: SessionState,
  now: number,
  page: string,
  was: Presence = HIDDEN,
): SessionState {
  return { ...advance(s, now, was), page }
}

export const joinTab = (s: SessionState, tab: string): SessionState =>
  s.tabs.includes(tab) ? s : { ...s, tabs: [...s.tabs, tab].slice(-20) }

export const leaveTab = (s: SessionState, tab: string): SessionState => ({
  ...s,
  tabs: s.tabs.filter((t) => t !== tab),
})

export const expired = (s: SessionState, now: number) => now - s.lastActivity > SESSION_GAP_MS

const secs = (ms: number) => Math.round(ms / 1000)

export function payloadOf(s: SessionState, app: string, end?: EndReason): SessionPayload {
  const pages: Record<string, number> = {}
  for (const [page, ms] of Object.entries(s.pages)) if (secs(ms) > 0) pages[page] = secs(ms)
  return {
    key: s.key,
    app,
    startedAt: new Date(s.startedAt).toISOString(),
    active: secs(s.activeMs),
    visible: secs(s.visibleMs),
    pageviews: s.pageviews,
    entry: s.entry,
    last: s.page,
    pages,
    login: s.login,
    pings: s.pings + 1,
    ...(end && { end }),
  }
}

export const signatureOf = (p: SessionPayload) =>
  [p.active, p.visible, p.pageviews, p.last, p.login, p.end ?? ""].join("|")

export function restore(raw: string | null): SessionState | null {
  if (!raw) return null
  try {
    const s = JSON.parse(raw) as Partial<SessionState>
    const nums = [s.startedAt, s.lastTick, s.lastActivity, s.activeMs, s.visibleMs, s.pageviews]
    if (typeof s.key !== "string" || !nums.every((n) => typeof n === "number")) return null
    if (typeof s.page !== "string" || typeof s.entry !== "string") return null
    return {
      ...(s as SessionState),
      pages: s.pages && typeof s.pages === "object" ? s.pages : {},
      login: s.login === "new" ? "new" : "cached",
      pings: typeof s.pings === "number" ? s.pings : 0,
      owner: typeof s.owner === "string" ? s.owner : "",
      tabs: Array.isArray(s.tabs) ? s.tabs.filter((t) => typeof t === "string") : [],
      sentAt: typeof s.sentAt === "number" ? s.sentAt : 0,
    }
  } catch {
    return null
  }
}
