
export interface ClientErrorInput {
  area: string
  kind: string
  op?: string | null
  status?: number | null
  message?: string | null
  detail?: string | null
  error?: unknown
  extra?: string | null
}

type Sender = typeof import("@/lib/clientErrorsSend")
type Run = (m: Sender, page: string, pathname: string) => void

function later(run: Run): void {
  try {
    if (import.meta.env.DEV && !import.meta.env.VITEST) return
    if (navigator.onLine === false) return
    const { pathname, search } = location
    import("@/lib/clientErrorsSend").then(
      (m) => run(m, `${pathname}${search}`, pathname),
      () => {},
    )
  } catch {
  }
}

export function reportClientError(input: ClientErrorInput): void {
  later((m, page, path) => m.record(input, page, path))
}

export function reportGraphFailure(method: string, url: string, status: number, code?: string) {
  if (status < 403 || status === 404) return
  later((m, page, path) => {
    const input = m.graphInput(method, url, status, code)
    if (input) m.record(input, page, path)
  })
}

export function watchUncaughtErrors(): void {
  window.addEventListener("error", (e) => {
    const value = e.error ?? e.message
    later((m, page, path) => m.uncaught("window.error", value, e.filename ?? "", page, path))
  })
  window.addEventListener("unhandledrejection", (e) => {
    later((m, page, path) => m.uncaught("promise", e.reason, "", page, path))
  })
}
