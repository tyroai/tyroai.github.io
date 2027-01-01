import { reportClientError } from "@/lib/clientErrors"
import { onSessionClear } from "@/lib/sessionCache"

const KEY = "tyro-auth-failure"

export function rememberAuthFailure(op: string, reason: string): void {
  try {
    if (sessionStorage.getItem(KEY)) return
    sessionStorage.setItem(KEY, JSON.stringify({ op, reason, at: new Date().toISOString() }))
  } catch {
  }
}

export function flushAuthFailure(): void {
  try {
    const raw = sessionStorage.getItem(KEY)
    if (!raw) return
    sessionStorage.removeItem(KEY)
    const { op, reason, at } = JSON.parse(raw)
    reportClientError({ area: "selfservice", kind: "auth", op, message: reason, detail: at })
  } catch {
  }
}

onSessionClear(function clearAuthFailure() {
  try {
    sessionStorage.removeItem(KEY)
  } catch {
  }
})
