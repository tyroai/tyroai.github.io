const PREFIX = "tyro-snap-v1:"
const MAX_CHARS = 200_000

export function fnv1a(text: string): string {
  let h = 0x811c9dc5
  for (let i = 0; i < text.length; i += 1) {
    h ^= text.charCodeAt(i)
    h = Math.imul(h, 0x01000193)
  }
  return (h >>> 0).toString(36)
}

function dayOf(at: number): string {
  const d = new Date(at)
  return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`
}

interface Stored<T> {
  who: string
  day: string
  at: number
  value: T
}

function store(): Storage | null {
  try {
    return window.localStorage
  } catch {
    return null
  }
}

export function readSnapshot<T>(
  name: string,
  account: string | null | undefined,
  {
    revive,
    now = Date.now(),
    maxAgeMs,
  }: { revive?: (value: T) => T; now?: number; maxAgeMs?: number } = {},
): { at: number; value: T } | null {
  if (!account) return null
  try {
    const raw = store()?.getItem(PREFIX + name)
    if (!raw) return null
    const saved = JSON.parse(raw) as Stored<T>
    if (saved?.who !== fnv1a(account)) return null
    const fresh = maxAgeMs != null ? now - saved.at <= maxAgeMs : saved.day === dayOf(now)
    if (!fresh) return null
    return { at: saved.at, value: revive ? revive(saved.value) : saved.value }
  } catch {
    return null
  }
}

export function writeSnapshot<T>(
  name: string,
  account: string | null | undefined,
  value: T,
  now = Date.now(),
): void {
  if (!account) return
  try {
    const text = JSON.stringify({ who: fnv1a(account), day: dayOf(now), at: now, value })
    if (text.length > MAX_CHARS) {
      console.info(`[snapshot] ${name}: ${Math.round(text.length / 1024)} KB, sınır aşıldı`)
      store()?.removeItem(PREFIX + name)
      return
    }
    store()?.setItem(PREFIX + name, text)
  } catch {
  }
}

export function reviveDates<O extends Record<string, unknown>>(item: O, keys: (keyof O)[]): O {
  const out: Record<string, unknown> = { ...item }
  for (const k of keys) {
    const v = item[k]
    if (typeof v === "string") {
      const d = new Date(v)
      out[k as string] = Number.isNaN(d.getTime()) ? null : d
    }
  }
  return out as O
}
