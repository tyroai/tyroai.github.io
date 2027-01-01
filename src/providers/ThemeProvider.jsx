import { createContext, useCallback, useEffect, useLayoutEffect, useMemo, useState } from "react"
import { useLocation } from "react-router-dom"
import { isLightOnlyPage, isPublicPage } from "@/lib/publicPages"

const STORAGE_KEY = "tyro-theme"
const VALID = ["light", "dark"]
const DEFAULT_THEME = "light"
const PUBLIC_DEFAULT = "dark"

export const ThemeContext = createContext(null)

function readInitial() {
  if (typeof window === "undefined") return DEFAULT_THEME
  const saved = window.localStorage.getItem(STORAGE_KEY)
  return VALID.includes(saved) ? saved : DEFAULT_THEME
}

export function ThemeProvider({ children }) {
  const [preference, setPreference] = useState(readInitial)
  const theme = preference
  const { pathname } = useLocation()
  const onPublic = isPublicPage(pathname)
  const [publicTheme, setPublicTheme] = useState(PUBLIC_DEFAULT)
  const [wasOnPublic, setWasOnPublic] = useState(onPublic)
  if (onPublic !== wasOnPublic) {
    setWasOnPublic(onPublic)
    if (onPublic) setPublicTheme(PUBLIC_DEFAULT)
  }
  const effective = isLightOnlyPage(pathname) ? "light" : onPublic ? publicTheme : theme

  useLayoutEffect(() => {
    document.documentElement.classList.toggle("dark", effective === "dark")
  }, [effective])
  useEffect(() => {
    window.localStorage.setItem(STORAGE_KEY, preference)
  }, [preference])

  const setTheme = useCallback(
    (next) => {
      const value = VALID.includes(next) ? next : DEFAULT_THEME
      if (onPublic) setPublicTheme(value)
      else setPreference(value)
    },
    [onPublic],
  )
  const toggle = useCallback(() => {
    const flip = (t) => (t === "dark" ? "light" : "dark")
    if (onPublic) setPublicTheme(flip)
    else setPreference(flip(theme))
  }, [onPublic, theme])

  const shownPreference = onPublic ? publicTheme : preference
  const value = useMemo(
    () => ({ theme: effective, preference: shownPreference, setTheme, toggle }),
    [effective, shownPreference, setTheme, toggle],
  )

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>
}
