/**
 * Kadran notlarının "gördüm" kaydı (`tyro-kadran-seen-v1`): kişi notun eylemine bastıysa (Gör,
 * Özet, Takvim) o not bir daha çıkmaz. Anahtar notun konusu (`st:leave:123:approved`,
 * `follow:<etkinlik>`, `week:<pazartesi>`) — ad, tarih ya da metin değil. Kişisel sayılır (çıkışta
 * silinir); kayıt 30 günde düşer.
 */
const KEY = "tyro-kadran-seen-v1"
const EVENT = "tyro:kadran-seen"
const KEEP_MS = 30 * 86_400_000

export function readSeenRaw(): string {
  try {
    return window.localStorage.getItem(KEY) ?? ""
  } catch {
    return ""
  }
}

export function parseSeen(raw: string): ReadonlySet<string> {
  try {
    const v = raw ? JSON.parse(raw) : {}
    return new Set(v && typeof v === "object" ? Object.keys(v) : [])
  } catch {
    return new Set()
  }
}

function readStore(): Record<string, number> {
  try {
    const v = JSON.parse(readSeenRaw() || "{}")
    return v && typeof v === "object" ? v : {}
  } catch {
    return {}
  }
}

export function markSeen(key: string, now = Date.now()): void {
  const prev = readStore()
  const next: Record<string, number> = {}
  for (const [k, at] of Object.entries(prev)) if (now - at < KEEP_MS) next[k] = at
  next[key] = now
  try {
    window.localStorage.setItem(KEY, JSON.stringify(next))
  } catch {
    return
  }
  window.dispatchEvent(new Event(EVENT))
}

export function subscribeSeen(callback: () => void): () => void {
  window.addEventListener(EVENT, callback)
  window.addEventListener("storage", callback)
  return () => {
    window.removeEventListener(EVENT, callback)
    window.removeEventListener("storage", callback)
  }
}
