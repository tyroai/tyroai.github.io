import { useEffect, useState } from "react"
import type { createSessionCache } from "@/lib/sessionCache"

export type RecordRead<T> = { status: "loading" | "ready" | "error"; rows: T[] }

type Cache<T> = ReturnType<typeof createSessionCache<string, T[]>>

/**
 * Açık kaydın yanında ayrıca okunan liste (onay kimde, geçmiş): pencere beklemez, okunan kısa süre
 * bellekte kalır, uçuştaki okuma paylaşılır.
 */
export function useRecordRead<T>(
  cache: Cache<T>,
  read: (kind: string, id: string) => Promise<T[]>,
  kind: string,
  id: string,
): RecordRead<T> {
  const key = `${kind}:${id}`
  const [state, setState] = useState<{ key: string; value: RecordRead<T> } | null>(null)

  useEffect(() => {
    if (cache.get(key)) return undefined
    let alive = true
    const done = (value: RecordRead<T>) => alive && setState({ key, value })
    cache
      .dedupe(key, (commit) =>
        read(kind, id).then((rows) => {
          commit(rows)
          return rows
        }),
      )
      .then(
        (rows) => done({ status: "ready", rows }),
        () => done({ status: "error", rows: [] }),
      )
    return () => {
      alive = false
    }
  }, [cache, read, key, kind, id])

  if (state?.key === key) return state.value
  const known = cache.get(key)
  return known ? { status: "ready", rows: known } : { status: "loading", rows: [] }
}
