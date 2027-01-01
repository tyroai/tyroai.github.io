import { useCallback, useSyncExternalStore } from "react"
import { likeStore, recordOf } from "@/features/feed/lib/feedReactions"

export function useFeedLike(post) {
  const { items } = useSyncExternalStore(
    likeStore.subscribe,
    likeStore.getSnapshot,
    likeStore.getSnapshot,
  )
  const liked = Boolean(recordOf(items, post))
  const count = likeStore.countOf(post)
  const toggle = useCallback(() => likeStore.toggle(post), [post])
  return { liked, count, toggle }
}
