
type Tracker = typeof import("@/lib/sessionTracker")

let tracker: Tracker | null = null
let loading: Promise<Tracker | null> | null = null
let pendingPage: string | null = null

const enabled = () => !(import.meta.env.DEV && !import.meta.env.VITEST)

export function pageKey(pathname: string, search: string): string {
  const tab = new URLSearchParams(search).get("tab")
  return tab ? `${pathname}?tab=${tab}` : pathname
}

export function trackAppPage(pathname: string, search: string): void {
  if (!enabled()) return
  const page = pageKey(pathname, search)
  if (tracker) {
    tracker.trackPage(page)
    return
  }
  pendingPage = page
  loading ??= import("@/lib/sessionTracker").then(
    (m) => {
      tracker = m
      m.startTracking(pendingPage ?? page)
      return m
    },
    () => null,
  )
}

export function endAppSession(): void {
  try {
    tracker?.endTracking("logout")
  } catch {
  }
}
