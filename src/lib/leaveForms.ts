
export interface FormLeave {
  id: string
  start: string | Date
  end?: string | Date | null
  statusKind?: string
}

export interface DueForm {
  id: string
  start: Date
  end: Date
}

const KEY = "tyro-leave-form-sent-v1"
const EVENT = "tyro:leave-form-sent"
const VOID = /cancel|reject|declin|void|iptal|red/i
export const FORM_HORIZON_DAYS = 30
export const FORM_SOON_DAYS = 2
const KEEP_MS = 180 * 86_400_000

const dayStart = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate())
const toDate = (v: string | Date) => (v instanceof Date ? v : new Date(v))

function readRaw(): Record<string, number> {
  try {
    const v = JSON.parse(window.localStorage.getItem(KEY) ?? "{}")
    return v && typeof v === "object" ? v : {}
  } catch {
    return {}
  }
}

export function readSentFormsRaw(): string {
  try {
    return window.localStorage.getItem(KEY) ?? ""
  } catch {
    return ""
  }
}

export function parseSentForms(raw: string): ReadonlySet<string> {
  try {
    const v = raw ? JSON.parse(raw) : {}
    return new Set(v && typeof v === "object" ? Object.keys(v) : [])
  } catch {
    return new Set()
  }
}

export function readSentForms(): ReadonlySet<string> {
  return new Set(Object.keys(readRaw()))
}

export function markLeaveFormSent(id: string, now = Date.now()): void {
  if (!id) return
  const next: Record<string, number> = {}
  for (const [k, at] of Object.entries(readRaw())) if (now - at < KEEP_MS) next[k] = at
  next[String(id)] = now
  try {
    window.localStorage.setItem(KEY, JSON.stringify(next))
  } catch {
    return
  }
  window.dispatchEvent(new Event(EVENT))
}

export function subscribeSentForms(callback: () => void): () => void {
  window.addEventListener(EVENT, callback)
  window.addEventListener("storage", callback)
  return () => {
    window.removeEventListener(EVENT, callback)
    window.removeEventListener("storage", callback)
  }
}

export function dueLeaveForms(
  leaves: readonly FormLeave[] | null | undefined,
  sent: ReadonlySet<string>,
  now: Date,
): DueForm[] {
  if (!Array.isArray(leaves)) return []
  const today = dayStart(now)
  const horizon = new Date(today)
  horizon.setDate(horizon.getDate() + FORM_HORIZON_DAYS)
  const out: DueForm[] = []
  for (const leave of leaves) {
    if (!leave?.id || !leave.start || sent.has(String(leave.id))) continue
    if (VOID.test(leave.statusKind ?? "")) continue
    const start = toDate(leave.start)
    const end = toDate(leave.end ?? leave.start)
    if (Number.isNaN(start.getTime()) || start < today || start > horizon) continue
    out.push({ id: String(leave.id), start, end })
  }
  return out.sort((a, b) => a.start.getTime() - b.start.getTime())
}

export function soonLeaveForm(due: readonly DueForm[], now: Date): DueForm | null {
  const limit = dayStart(now)
  limit.setDate(limit.getDate() + FORM_SOON_DAYS)
  return due.find((d) => dayStart(d.start) <= limit) ?? null
}
