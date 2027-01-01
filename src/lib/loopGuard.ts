export const LOOP_WINDOW_MS = 60_000
export const LOOP_MAX = 20

const hits = new Map<number, number[]>()
const warned = new Set<number>()

function fnv1a(text: string): number {
  let h = 0x811c9dc5
  for (let i = 0; i < text.length; i += 1) {
    h ^= text.charCodeAt(i)
    h = Math.imul(h, 0x01000193)
  }
  return h >>> 0
}

export function maskPath(url: string): string {
  const path = url.replace(/^https?:\/\/[^/]+/, "").split("?")[0]
  return path
    .split("/")
    .map((seg) =>
      /@|%40/.test(seg) ||
      /^[0-9a-f]{8}-[0-9a-f]{4}-/i.test(seg) ||
      (seg.length >= 12 && /[0-9=]/.test(seg))
        ? ":id"
        : seg,
    )
    .join("/")
}

export function loopTripped(method: string, url: string, body: unknown, now = Date.now()): boolean {
  const key = fnv1a(`${method} ${url} ${body === undefined ? "" : JSON.stringify(body)}`)
  const recent = (hits.get(key) ?? []).filter((t) => now - t < LOOP_WINDOW_MS)
  recent.push(now)
  hits.set(key, recent)
  if (hits.size > 500) {
    for (const [k, list] of hits) if (now - list[list.length - 1] >= LOOP_WINDOW_MS) hits.delete(k)
  }
  if (recent.length <= LOOP_MAX) return false
  if (!warned.has(key)) {
    warned.add(key)
    console.warn(
      `[graph] döngü sigortası: aynı istek 1 dakikada ${recent.length} kez — durduruldu: ${method} ${maskPath(url)}`,
    )
  }
  return true
}

export function resetLoopGuard(): void {
  hits.clear()
  warned.clear()
}
