import { createContext, useCallback, useEffect, useMemo, useState } from "react"
import { useLocation } from "react-router-dom"
import { OTHER_SCOPES, appScopeFor, readPref, savePref } from "@/lib/appScope"
import { isLightOnlyPage } from "@/lib/publicPages"

const VALID = ["light", "dark"]

export const ThemeContext = createContext(null)

const valid = (v) => (VALID.includes(v) ? v : null)

function sharedTheme() {
  try {
    return localStorage.getItem("tyro-theme")
  } catch {
    return null
  }
}

const readChoices = () =>
  Object.fromEntries(OTHER_SCOPES.map((scope) => [scope, valid(readPref("theme", scope))]))

export function ThemeProvider({ children }) {
  const { pathname } = useLocation()
  const scope = appScopeFor(pathname)
  const [tradeTheme, setTradeTheme] = useState(() => valid(sharedTheme()) ?? valid(readPref("theme", "trade")) ?? "light")
  const [choices, setChoices] = useState(readChoices)
  const theme = scope === "trade" ? tradeTheme : (choices[scope] ?? tradeTheme)

  const lightOnly = isLightOnlyPage(pathname)
  useEffect(() => {
    const dark = theme === "dark" && !lightOnly
    document.documentElement.classList.toggle("dark", dark)
    document.documentElement.dataset.tyTheme = dark ? "dark" : "light"
    document.querySelector('meta[name="theme-color"]')?.setAttribute("content", dark ? "#08080b" : "#f4f4f6")
  }, [theme, lightOnly])

  useEffect(() => {
    savePref("theme", "trade", tradeTheme)
    try {
      localStorage.setItem("tyro-theme", tradeTheme)
    } catch {
      return
    }
  }, [tradeTheme])

  const setTheme = useCallback(
    (next) => {
      const value = valid(next) ?? "light"
      if (scope === "trade") {
        setTradeTheme(value)
      } else {
        setChoices((prev) => ({ ...prev, [scope]: value }))
        savePref("theme", scope, value)
      }
    },
    [scope],
  )
  const toggle = useCallback(() => setTheme(theme === "dark" ? "light" : "dark"), [theme, setTheme])

  const value = useMemo(() => ({ theme, setTheme, toggle }), [theme, setTheme, toggle])

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>
}
