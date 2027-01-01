import { useCallback, useEffect, useState } from "react"
import { useLocale } from "@/hooks/useLocale"
import { loadRmDictionary, rmDictionaryFor, rmText } from "@/features/rm/lib/i18n"

export function useRmText() {
  const { t, locale } = useLocale()
  const [version, setVersion] = useState(0)
  useEffect(() => {
    if (rmDictionaryFor(locale)) return undefined
    let alive = true
    loadRmDictionary(locale)
      .then(() => alive && setVersion((v) => v + 1))
      .catch(() => {})
    return () => {
      alive = false
    }
  }, [locale])
  const rt = useCallback(
    (key, vars) => rmText(rmDictionaryFor(locale) ? locale : "tr", key, vars),
    [locale, version],
  )
  return { rt, t, locale }
}
