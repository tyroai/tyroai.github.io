import { createContext, useCallback, useEffect, useMemo, useState } from "react"
import { FALLBACK, getDictionary, loadDictionary } from "@/data/dictionaries"
import { useLocation } from "react-router-dom"
import { OTHER_SCOPES, appScopeFor, initialScope, readPref, savePref } from "@/lib/appScope"
import { getAppLocale, setNumberLocale } from "@/lib/numberLocale"

export const LOCALES = ["tr", "en", "ru", "ar"]
const DEFAULT = "en"

export const LocaleContext = createContext(null)

const validLocale = (v) => (LOCALES.includes(v) ? v : null)
const readSaved = (scope) => validLocale(readPref("locale", scope))

const readChoices = () => Object.fromEntries(OTHER_SCOPES.map((scope) => [scope, readSaved(scope)]))

export function readInitialLocale() {
  if (typeof window === "undefined") return DEFAULT
  const trade = readSaved("trade") ?? DEFAULT
  const scope = initialScope()
  return scope === "trade" ? trade : (readSaved(scope) ?? trade)
}

export function readInitialLocales() {
  const trade = readSaved("trade") ?? DEFAULT
  return [...new Set([readInitialLocale(), trade, ...OTHER_SCOPES.map((scope) => readSaved(scope) ?? trade)])]
}

setNumberLocale(readInitialLocale())

export function LocaleProvider({ children }) {
  const scope = appScopeFor(useLocation().pathname)
  const [tradeLocale, setTradeLocale] = useState(() => readSaved("trade") ?? DEFAULT)
  const [choices, setChoices] = useState(readChoices)
  const locale = scope === "trade" ? tradeLocale : (choices[scope] ?? tradeLocale)

  if (getAppLocale() !== locale) setNumberLocale(locale)

  useEffect(() => {
    savePref("locale", "trade", tradeLocale)
  }, [tradeLocale])

  useEffect(() => {
    document.documentElement.setAttribute("lang", locale)
    document.documentElement.setAttribute("dir", "ltr")
    const tagline = (getDictionary(locale) ?? FALLBACK)["app.tagline"] ?? FALLBACK["app.tagline"]
    document.title = `tyro Trade - ${tagline}`
  }, [locale])

  const t = useCallback(
    (key, fallbackOrVars, maybeVars) => {
      const varsGiven = typeof fallbackOrVars === "object" && fallbackOrVars !== null
      const fallback = varsGiven ? undefined : fallbackOrVars
      const vars = varsGiven ? fallbackOrVars : maybeVars

      const dict = getDictionary(locale) ?? FALLBACK
      const value = dict[key] ?? FALLBACK[key] ?? fallback ?? key
      if (!vars) return value
      return String(value).replace(/\{(\w+)\}/g, (m, name) =>
        vars[name] != null ? String(vars[name]) : m,
      )
    },
    [locale],
  )

  const setLocale = useCallback(
    async (next) => {
      const target = LOCALES.includes(next) ? next : DEFAULT
      await loadDictionary(target)
      if (scope === "trade") {
        setTradeLocale(target)
      } else {
        setChoices((prev) => ({ ...prev, [scope]: target }))
        savePref("locale", scope, target)
      }
    },
    [scope],
  )

  const toggle = useCallback(
    () => setLocale(LOCALES[(LOCALES.indexOf(locale) + 1) % LOCALES.length]),
    [locale, setLocale],
  )

  const value = useMemo(
    () => ({ locale, setLocale, toggle, t }),
    [locale, setLocale, toggle, t],
  )

  return <LocaleContext.Provider value={value}>{children}</LocaleContext.Provider>
}
