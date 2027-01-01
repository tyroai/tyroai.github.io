
export const READ_RETRY_DELAY_MS = 1500

let lastChange = 0

if (typeof window !== "undefined") {
  const mark = () => {
    lastChange = Date.now()
  }
  window.addEventListener("online", mark)
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible") mark()
  })
}

export function isRead(init: RequestInit | undefined): boolean {
  const method = (init?.method ?? "GET").toUpperCase()
  return method === "GET" || method === "HEAD"
}

export function shouldRetryRead(
  init: RequestInit | undefined,
  err: unknown,
  startedAt: number,
  changedAt: number = lastChange,
  online: boolean = typeof navigator === "undefined" ? true : navigator.onLine !== false,
): boolean {
  if (!isRead(init) || !online) return false
  const timeout = (err as Error | null)?.name === "TimeoutError"
  return !timeout || changedAt >= startedAt
}

export const waitBeforeRetry = (ms: number = READ_RETRY_DELAY_MS) =>
  new Promise<void>((resolve) => setTimeout(resolve, ms))

export function __markConnectionChange(at: number = Date.now()): void {
  lastChange = at
}
