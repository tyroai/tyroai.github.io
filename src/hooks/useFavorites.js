import { useCallback, useMemo, useSyncExternalStore } from "react"
import { useConfig } from "@/hooks/useConfig"
import { useAppLock } from "@/hooks/useAuthorizations"
import { appliesTo } from "@/lib/appLockPolicy"
import {
  favoriteMatches,
  getFavorites,
  getFavoritesServerSnapshot,
  subscribeFavorites,
  toggleFavorite,
} from "@/lib/favorites"

export function useFavorites() {
  const entries = useSyncExternalStore(subscribeFavorites, getFavorites, getFavoritesServerSnapshot)
  const { agents, aiApps, businessApps } = useConfig()
  const lock = useAppLock()

  const items = useMemo(() => {
    const catalogue = { agent: agents, aiApp: aiApps, businessApp: businessApps }
    const resolved = []
    for (const entry of entries) {
      const list = catalogue[entry.kind] ?? []
      const item = list.find((x) => favoriteMatches(entry, entry.kind, x))
      if (!item) continue
      if (appliesTo(entry.kind) && lock.isLocked(item.name)) continue
      resolved.push({ ...item, kind: entry.kind })
    }
    return resolved
  }, [entries, agents, aiApps, businessApps, lock])

  const isFavorite = useCallback(
    (kind, item) => entries.some((entry) => favoriteMatches(entry, kind, item)),
    [entries],
  )

  return { items, isFavorite, toggle: toggleFavorite }
}
