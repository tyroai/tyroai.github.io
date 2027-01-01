import { useCallback, useMemo, useSyncExternalStore } from "react"
import { getPrompts, subscribeCatalogue } from "@/data/prompts"
import { useLocale } from "@/hooks/useLocale"

export function usePrompts(agentName) {
  const { locale } = useLocale()
  const subscribe = useCallback((fn) => subscribeCatalogue(fn), [])
  const ready = useSyncExternalStore(
    subscribe,
    () => getPrompts(agentName, locale).topics.length > 0,
    () => false,
  )
  return useMemo(
    () => (ready ? getPrompts(agentName, locale) : { topics: [], starters: [] }),
    [ready, agentName, locale],
  )
}
