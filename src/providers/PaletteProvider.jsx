import { createContext, useCallback, useEffect, useMemo, useState } from "react"
import { useLocation } from "react-router-dom"
import { DEFAULT_PALETTE, getPalette, knownPaletteId, palettes } from "@/data/palettes"
import { isPublicPage, LOGIN_PATH } from "@/lib/publicPages"
import { PALETTE_KEY, readAiPalette, saveChoice } from "@/lib/paletteStorage"
import { WORD_CORPORATE } from "@/lib/wordColor"
import { isRmPath } from "@/lib/rm/paths"

const RM_STORAGE_KEY = "tyro-rm-palette"
export const RM_DEFAULT_PALETTE = "midnight"

function applyPalette(id) {
  document.documentElement.setAttribute("data-palette", id)
  document.documentElement.setAttribute("data-palette-group", getPalette(id).group)
}

export const LOGIN_PALETTE = DEFAULT_PALETTE

const VALID = new Set(palettes.map((p) => p.id))

const WORD_STORAGE_KEY = "tyro-word-color"

export const PaletteContext = createContext(null)

function readSaved(key, fallback) {
  if (typeof window === "undefined") return fallback
  return knownPaletteId(window.localStorage.getItem(key)) ?? fallback
}

export function PaletteProvider({ children }) {
  const [aiPalette, setAiPalette] = useState(() =>
    typeof window === "undefined" ? DEFAULT_PALETTE : readAiPalette(window.localStorage),
  )
  const [rmPalette, setRmPalette] = useState(() => readSaved(RM_STORAGE_KEY, RM_DEFAULT_PALETTE))
  const [savedWordColor, setSavedWordColor] = useState(() =>
    readSaved(WORD_STORAGE_KEY, WORD_CORPORATE),
  )
  const { pathname } = useLocation()
  const inRm = isRmPath(pathname)
  const palette = inRm ? rmPalette : aiPalette
  const pinned = pathname === LOGIN_PATH || isPublicPage(pathname) ? LOGIN_PALETTE : null

  if (typeof document !== "undefined") {
    const shown = pinned ?? palette
    if (document.documentElement.getAttribute("data-palette") !== shown) applyPalette(shown)
  }

  useEffect(() => {
    applyPalette(pinned ?? palette)
  }, [palette, pinned])

  const setPalette = useCallback(
    (id) => {
      if (inRm) {
        const next = VALID.has(id) ? id : RM_DEFAULT_PALETTE
        if (!pinned) applyPalette(next)
        setRmPalette(next)
        saveChoice(window.localStorage, RM_STORAGE_KEY, next)
      } else {
        const next = VALID.has(id) ? id : DEFAULT_PALETTE
        if (!pinned) applyPalette(next)
        setAiPalette(next)
        saveChoice(window.localStorage, PALETTE_KEY, next)
      }
    },
    [inRm, pinned],
  )
  const setWordColor = useCallback((id) => {
    const next = VALID.has(id) ? id : WORD_CORPORATE
    setSavedWordColor(next)
    saveChoice(window.localStorage, WORD_STORAGE_KEY, next)
  }, [])
  const wordColor = pinned ? WORD_CORPORATE : savedWordColor

  const value = useMemo(
    () => ({ palette, setPalette, palettes, wordColor, setWordColor }),
    [palette, setPalette, wordColor, setWordColor],
  )

  return <PaletteContext.Provider value={value}>{children}</PaletteContext.Provider>
}
