import { useDeferredValue, useMemo, useState } from "react"
import { useLocale } from "@/hooks/useLocale"
import { useToday } from "@/hooks/useToday"
import { narrate } from "@/lib/narrate"

export function useNarrate(kind = null, { delegate = false } = {}) {
  const { locale } = useLocale()
  const today = useToday()
  const [text, setText] = useState("")
  const deferred = useDeferredValue(text)
  const result = useMemo(
    () => narrate(deferred, { today, kind, locale, delegate }),
    [deferred, today, kind, locale, delegate],
  )
  return { text, setText, result, enabled: locale === "tr" }
}
