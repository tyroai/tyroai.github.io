const named = (load, name) => () => load().then((m) => ({ default: m[name] }))

export const ROUTE_CHUNKS = {
  myspace: named(() => import("@/features/myspace/MySpacePage"), "MySpacePage"),
  feed: named(() => import("@/features/feed/FeedPage"), "FeedPage"),
  todo: named(() => import("@/features/todo/TodoPage"), "TodoPage"),
  plan: named(() => import("@/features/plan/PlanPage"), "PlanPage"),
  find: named(() => import("@/features/feed/find/FindPage"), "FindPage"),
  selfservice: named(() => import("@/features/selfservice/SelfServicePage"), "SelfServicePage"),
  selfservicev2: named(
    () => import("@/features/selfservice/v2/SelfServiceV2Page"),
    "SelfServiceV2Page",
  ),
  tibot: named(() => import("@/features/selfservice/tibot/TibotPage"), "TibotPage"),
  approvals: named(() => import("@/features/selfservice/approvals/ApprovalsPage"), "ApprovalsPage"),
  widgets: named(() => import("@/features/widgets/WidgetsPage"), "WidgetsPage"),
  dashboard: named(() => import("@/features/dashboard/AppLauncher"), "AppLauncher"),
  chat: named(
    () =>
      Promise.all([
        import("@/features/chat/ChatScreen"),
        import("@/data/prompts").then((m) => m.preloadPrompts()),
      ]).then(([m]) => m),
    "ChatScreen",
  ),
  help: named(() => import("@/features/help/HelpPage"), "HelpPage"),
  profile: named(() => import("@/features/profile/ProfilePage"), "ProfilePage"),
  "whats-new": named(() => import("@/features/changelog/WhatsNewPage"), "WhatsNewPage"),
  security: named(() => import("@/features/security/SecurityPage"), "SecurityPage"),
  rm: () => import("@/features/rm/RmSection"),
  tyrotibot: () => import("@/features/tibotreport/TibotSection"),
}

const requested = new Set()

function frugal() {
  if (import.meta.env.DEV) return true
  const c = typeof navigator !== "undefined" ? navigator.connection : null
  return !!c && (c.saveData || /(^|-)2g$/.test(c.effectiveType ?? ""))
}

export function prefetchRoute(id) {
  const load = ROUTE_CHUNKS[id]
  if (!load || requested.has(id) || frugal()) return
  requested.add(id)
  load().catch(() => requested.delete(id))
}

export const loadRequestForm = () => import("@/features/selfservice/request/RequestDialog")

export function preloadRequestForm() {
  loadRequestForm().catch(() => {})
}

const IDLE_ORDER = ["chat", "myspace", "feed", "todo", "selfservice", "calendar"]

export const IDLE_START_MS = 3000
export const IDLE_GAP_MS = 1500

export function prefetchOnIdle(allowed = () => true) {
  if (typeof window === "undefined" || frugal()) return () => {}
  const idle = window.requestIdleCallback ?? ((fn) => window.setTimeout(fn, 1500))
  const cancel = window.cancelIdleCallback ?? window.clearTimeout
  const queue = IDLE_ORDER.filter(allowed)
  let handle = null
  let timer = null
  const later = (ms) => {
    timer = window.setTimeout(() => (handle = idle(next, { timeout: 4000 })), ms)
  }
  const next = () => {
    const id = queue.shift()
    if (!id || document.visibilityState === "hidden") return
    prefetchRoute(id)
    later(IDLE_GAP_MS)
  }
  const start = () => later(IDLE_START_MS)
  if (document.readyState === "complete") start()
  else window.addEventListener("load", start, { once: true })
  return () => {
    window.removeEventListener("load", start)
    window.clearTimeout(timer)
    if (handle != null) cancel(handle)
  }
}
