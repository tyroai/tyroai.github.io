// ════════════════════════════════════════════════════════════════════════════
// logoTheme — Ayarlar → Tema seçimi (prefs içinde `logoTheme`). Değişince açık
// bileşenler (kenar çubuğu, giriş) hemen yeniden çizilsin diye olay yayınlar.
// ════════════════════════════════════════════════════════════════════════════
import { useSyncExternalStore } from 'react'
import { readPrefs, writePrefs } from './prefs.js'
import { DEFAULT_LOGO_THEME, LOGO_THEMES, type LogoThemeId } from '../../components/logoColors'

const EVENT = 'tyroforecast:logo-theme'

export function readLogoTheme(): LogoThemeId {
  const t = readPrefs()?.logoTheme
  return t && t in LOGO_THEMES ? (t as LogoThemeId) : DEFAULT_LOGO_THEME
}

export function writeLogoTheme(theme: LogoThemeId) {
  writePrefs({ logoTheme: theme })
  window.dispatchEvent(new Event(EVENT))
}

function subscribe(cb: () => void) {
  window.addEventListener(EVENT, cb)
  window.addEventListener('storage', cb)
  return () => {
    window.removeEventListener(EVENT, cb)
    window.removeEventListener('storage', cb)
  }
}

export function useLogoTheme(): LogoThemeId {
  return useSyncExternalStore(subscribe, readLogoTheme, () => DEFAULT_LOGO_THEME)
}
