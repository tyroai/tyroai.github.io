import { strings as trCore } from "@/data/strings.tr"
import { isPublicPage, LOGIN_PATH } from "@/lib/publicPages"

export const LOCALE_STORAGE_KEY = "tyro-locale-v2"
const LEGACY_KEY = "tyro-locale"

const loaded = { tr: { ...trCore } }
const LOADERS = {
  en: () => import("@/data/strings.en"),
  ru: () => import("@/data/strings.ru"),
  ar: () => import("@/data/strings.ar"),
}
const pending = {}

export function addTurkishPart(part) {
  Object.assign(loaded.tr, part)
}

export function dictionaryFor(locale) {
  return loaded[locale] ?? null
}

export function loadDictionary(locale) {
  if (loaded[locale]) return Promise.resolve(loaded[locale])
  const load = LOADERS[locale]
  if (!load) return Promise.resolve(loaded.tr)
  pending[locale] ??= load()
    .then((mod) => {
      loaded[locale] = mod.strings
      return mod.strings
    })
    .catch((err) => {
      delete pending[locale]
      throw err
    })
  return pending[locale]
}

export function chosenLocale() {
  try {
    const chosen = window.localStorage.getItem(LOCALE_STORAGE_KEY)
    if (chosen) return chosen
    const legacy = window.localStorage.getItem(LEGACY_KEY)
    if (legacy == null) return null
    window.localStorage.removeItem(LEGACY_KEY)
    if (!LOADERS[legacy]) return null
    window.localStorage.setItem(LOCALE_STORAGE_KEY, legacy)
    return legacy
  } catch {
    return null
  }
}

export function saveChosenLocale(locale) {
  try {
    window.localStorage.setItem(LOCALE_STORAGE_KEY, locale)
  } catch {
  }
}

export function defaultLocaleFor(pathname) {
  const path = pathname.replace(/\/+$/, "") || "/"
  return path === LOGIN_PATH || isPublicPage(path) ? "en" : "tr"
}
