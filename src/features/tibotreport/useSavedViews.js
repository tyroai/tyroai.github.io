import { useSyncExternalStore } from "react"
import { currentQuery, savedViews, subscribeViews } from "./lib/views"

export function useSavedViews() {
  const views = useSyncExternalStore(subscribeViews, savedViews)
  const query = useSyncExternalStore(subscribeViews, currentQuery)
  return { views, active: views.find((v) => v.query === query) ?? null }
}
