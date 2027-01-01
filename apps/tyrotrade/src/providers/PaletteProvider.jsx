import { createContext, useCallback, useEffect, useMemo, useState } from "react"
import { useLocation } from "react-router-dom"
import { DEFAULT_PALETTE, knownPaletteId, palettes } from "@/data/palettes"
import { OTHER_SCOPES, appScopeFor, readPref, savePref } from "@/lib/appScope"
import { isPublicPage } from "@/lib/publicPages"

const LOGIN_PATH = "/login"
export const LOGIN_PALETTE = DEFAULT_PALETTE

const VALID = new Set(palettes.map((p) => p.id))

export const PaletteContext = createContext(null)

export const CBOT_DEFAULT_PALETTE = "peach-sorbet"
export const NONAGRO_DEFAULT_PALETTE = "evergreen"
const SCOPE_DEFAULT = { cbot: CBOT_DEFAULT_PALETTE, nonagro: NONAGRO_DEFAULT_PALETTE }
const readSaved = (scope) => knownPaletteId(readPref("palette", scope))
const readChoices = () => Object.fromEntries(OTHER_SCOPES.map((scope) => [scope, readSaved(scope)]))

export function PaletteProvider({ children }) {
  const { pathname } = useLocation()
  const scope = appScopeFor(pathname)
  const [tradePalette, setTradePalette] = useState(() => readSaved("trade") ?? DEFAULT_PALETTE)
  const [choices, setChoices] = useState(readChoices)
  const palette = scope === "trade" ? tradePalette : (choices[scope] ?? SCOPE_DEFAULT[scope])
  const pinned = pathname === LOGIN_PATH || isPublicPage(pathname) ? LOGIN_PALETTE : null

  useEffect(() => {
    document.documentElement.setAttribute("data-palette", pinned ?? palette)
  }, [palette, pinned])

  useEffect(() => {
    savePref("palette", "trade", tradePalette)
  }, [tradePalette])

  const setPalette = useCallback(
    (id) => {
      const next = VALID.has(id) ? id : DEFAULT_PALETTE
      if (scope === "trade") {
        setTradePalette(next)
      } else {
        setChoices((prev) => ({ ...prev, [scope]: next }))
        savePref("palette", scope, next)
      }
    },
    [scope],
  )

  const appPalettes = useMemo(
    () => ({
      trade: tradePalette,
      cbot: choices.cbot ?? CBOT_DEFAULT_PALETTE,
      nonagro: choices.nonagro ?? NONAGRO_DEFAULT_PALETTE,
    }),
    [tradePalette, choices],
  )

  const value = useMemo(
    () => ({ palette, setPalette, palettes, appPalettes }),
    [palette, setPalette, appPalettes],
  )

  return <PaletteContext.Provider value={value}>{children}</PaletteContext.Provider>
}
