import { createContext, useCallback, useEffect, useMemo, useState } from "react"
import { useLocation } from "react-router-dom"
import { OTHER_SCOPES, appScopeFor, readPref, savePref } from "@/lib/appScope"
import { isLightOnlyPage } from "@/lib/publicPages"

const VALID = ["light", "dark"]

export const ThemeContext = createContext(null)

const valid = (v) => (VALID.includes(v) ? v : null)

function systemTheme() {
  if (typeof window === "undefined") return "light"
  return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light"
}

const readChoices = () =>
  Object.fromEntries(OTHER_SCOPES.map((scope) => [scope, valid(readPref("theme", scope))]))

/**
 * Mod (açık/koyu) her uygulamada ayrı: Trade'in seçimi `tyrotrade-theme`, ötekilerinki
 * `tyrotrade-<uygulama>-theme` (`lib/appScope`). Öbür uygulamada hiç seçim yapılmadıysa Trade'inkini
 * izler (varsayılan aynı); seçildiği andan sonra bağımsızdır. Yalnız Trade'in değeri her açılışta
 * yazılır; ötekilerinki yalnız kişi o uygulamadayken seçince.
 */
export function ThemeProvider({ children }) {
  const { pathname } = useLocation()
  const scope = appScopeFor(pathname)
  const [tradeTheme, setTradeTheme] = useState(() => valid(readPref("theme", "trade")) ?? systemTheme())
  const [choices, setChoices] = useState(readChoices)
  const theme = scope === "trade" ? tradeTheme : (choices[scope] ?? tradeTheme)

  // Giriş ve tanıtım sayfaları (`/login` · `/about` · `/team`) tema ne olursa olsun AÇIK: tasarımları
  // açık zemine göre (kişinin tercihi değişmez, sayfadan çıkınca geri gelir). `index.html`'deki
  // ilk-boyama betiği de aynı kuralı izler.
  const lightOnly = isLightOnlyPage(pathname)
  useEffect(() => {
    document.documentElement.classList.toggle("dark", theme === "dark" && !lightOnly)
  }, [theme, lightOnly])

  useEffect(() => {
    savePref("theme", "trade", tradeTheme)
  }, [tradeTheme])

  // useCallback so the context value's setTheme / toggle references stay
  // stable. Without these, the useMemo below would still produce a new
  // object every render (since setTheme/toggle would be fresh closures),
  // defeating the memoization for every consumer.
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

  // Memoize the context value object so the only reason consumers re-render
  // is an actual theme change, not a parent re-render of <ThemeProvider>.
  const value = useMemo(() => ({ theme, setTheme, toggle }), [theme, setTheme, toggle])

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>
}
