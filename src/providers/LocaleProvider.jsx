import { createContext, useCallback, useEffect, useMemo, useState } from "react"
import { useLocation } from "react-router-dom"
import {
  chosenLocale,
  defaultLocaleFor,
  dictionaryFor,
  loadDictionary,
  saveChosenLocale,
} from "@/lib/i18nDictionaries"

export const LOCALES = ["tr", "en", "ru", "ar"]
const DEFAULT = "tr"

export const LocaleContext = createContext(null)

function readChoice() {
  if (typeof window === "undefined") return null
  const chosen = chosenLocale()
  return LOCALES.includes(chosen) ? chosen : null
}

export function LocaleProvider({ children }) {
  const { pathname } = useLocation()
  const [choice, setChoice] = useState(readChoice)
  const locale = choice ?? defaultLocaleFor(pathname)
  const [loadedTick, setLoadedTick] = useState(0)

  useEffect(() => {
    if (dictionaryFor(locale)) return undefined
    let alive = true
    loadDictionary(locale)
      .then(() => alive && setLoadedTick((n) => n + 1))
      .catch(() => {})
    return () => {
      alive = false
    }
  }, [locale])

  useEffect(() => {
    document.documentElement.setAttribute("lang", locale)
    document.documentElement.setAttribute("dir", "ltr")
  }, [locale])

  const t = useCallback(
    (key, fallbackOrVars, maybeVars) => {
      const varsGiven = typeof fallbackOrVars === "object" && fallbackOrVars !== null
      const fallback = varsGiven ? undefined : fallbackOrVars
      const vars = varsGiven ? fallbackOrVars : maybeVars

      const dict = dictionaryFor(locale) ?? dictionaryFor(DEFAULT)
      const value =
        dict[key] ?? dictionaryFor("en")?.[key] ?? dictionaryFor(DEFAULT)[key] ?? fallback ?? key
      if (!vars) return value
      return String(value).replace(/\{(\w+)\}/g, (m, name) =>
        vars[name] != null ? String(vars[name]) : m,
      )
    },
    [locale, loadedTick],
  )

  const setLocale = useCallback((next) => {
    const target = LOCALES.includes(next) ? next : DEFAULT
    loadDictionary(target)
      .then(() => {
        saveChosenLocale(target)
        setChoice(target)
      })
      .catch(() => {})
  }, [])

  const toggle = useCallback(
    () => setLocale(LOCALES[(LOCALES.indexOf(locale) + 1) % LOCALES.length]),
    [locale, setLocale],
  )

  const value = useMemo(() => ({ locale, setLocale, toggle, t }), [locale, setLocale, toggle, t])

  return <LocaleContext.Provider value={value}>{children}</LocaleContext.Provider>
}
