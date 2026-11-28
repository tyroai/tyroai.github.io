import { createContext, useCallback, useEffect, useMemo, useState } from "react"
import { useLocation } from "react-router-dom"
import { DEFAULT_PALETTE, knownPaletteId, palettes } from "@/data/palettes"
import { OTHER_SCOPES, appScopeFor, readPref, savePref } from "@/lib/appScope"
import { isPublicPage } from "@/lib/publicPages"

/**
 * The login page always wears Ocean Breeze, whatever palette the user picked
 * inside the app.
 *
 * It is the one screen that isn't theirs yet — the front door of the product,
 * where the brand has to look the same for everyone, including the person
 * seeing it for the first time. Pinned here, at the single place that writes
 * `data-palette`, rather than in LoginPage: the page's colours come from CSS
 * tokens that dozens of components read (down to the orb's --voiceorb-*), so
 * pinning it component by component left pieces behind — and it did, before
 * this: the logo and its gradient were hardcoded literals while the orb still
 * followed whatever the user had chosen.
 *
 * The user's own selection is NOT touched: it stays in state and in
 * localStorage, and comes straight back the moment they leave /login.
 */
const LOGIN_PATH = "/login"
// Login SABİT: kurumsal kimlik kullanıcının seçimine bırakılmaz. Uygulamanın
// varsayılanıyla aynı palet — ikisi ayrı yazılsaydı, biri değiştiğinde giriş
// ekranı sessizce farklı bir markaya dönerdi.
export const LOGIN_PALETTE = DEFAULT_PALETTE

const VALID = new Set(palettes.map((p) => p.id))

export const PaletteContext = createContext(null)

// Kaldırılmış palet kimliği yerine geçeniyle okunur; Trade'in etkisi bir sonraki açılış için yazar.
// CBOT'un varsayılan teması: seçim yapılmadıysa Trade'inkini değil bunu giyer.
export const CBOT_DEFAULT_PALETTE = "peach-sorbet"
// tyroEnergy'nun varsayılan teması: seçim yapılmadıysa Trade'inkini değil bunu giyer.
export const NONAGRO_DEFAULT_PALETTE = "evergreen"
const SCOPE_DEFAULT = { cbot: CBOT_DEFAULT_PALETTE, nonagro: NONAGRO_DEFAULT_PALETTE }
const readSaved = (scope) => knownPaletteId(readPref("palette", scope))
const readChoices = () => Object.fromEntries(OTHER_SCOPES.map((scope) => [scope, readSaved(scope)]))

/**
 * Tema (palet) her uygulamada ayrı: Trade'in seçimi `tyrotrade-palette`, ötekilerinki
 * `tyrotrade-<uygulama>-palette` (`lib/appScope`). Seçim yapılmadıysa uygulamanın varsayılanını
 * giyer (CBOT Peach Sorbet, tyroEnergy Evergreen); seçildiği andan sonra bağımsızdır. Yalnız
 * Trade'in değeri her açılışta yazılır; ötekilerinki yalnız kişi o uygulamadayken seçince.
 */
export function PaletteProvider({ children }) {
  const { pathname } = useLocation()
  const scope = appScopeFor(pathname)
  const [tradePalette, setTradePalette] = useState(() => readSaved("trade") ?? DEFAULT_PALETTE)
  const [choices, setChoices] = useState(readChoices)
  const palette = scope === "trade" ? tradePalette : (choices[scope] ?? SCOPE_DEFAULT[scope])
  // Tanıtım sayfaları (Hakkımızda · Ekibimiz) girişin uzantısı: aynı çivili palet.
  const pinned = pathname === LOGIN_PATH || isPublicPage(pathname) ? LOGIN_PALETTE : null

  useEffect(() => {
    document.documentElement.setAttribute("data-palette", pinned ?? palette)
  }, [palette, pinned])

  // Separate effect, and deliberately NOT keyed on `pinned`: persisting the
  // pinned value would turn a visit to the login page into a palette change.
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

  // Her uygulamanın KENDİ teması: uygulama geçişi menüsü ikisini yan yana çizer.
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
