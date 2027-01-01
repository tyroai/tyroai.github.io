import { strings as en } from "./strings.en"

const LOADERS = {
  tr: () => import("./strings.tr"),
  ru: () => import("./strings.ru"),
  ar: () => import("./strings.ar"),
}

const loaded = { en }
const parts = {}

export function addLocalePart(locale, part) {
  ;(parts[locale] ??= []).push(part)
  if (loaded[locale]) Object.assign(loaded[locale], part)
}

export const FALLBACK = en

export function getDictionary(locale) {
  return loaded[locale] ?? null
}

export async function loadDictionary(locale) {
  if (loaded[locale]) return loaded[locale]
  const load = LOADERS[locale]
  if (!load) return en
  try {
    const mod = await load()
    loaded[locale] = mod.strings
    for (const part of parts[locale] ?? []) Object.assign(mod.strings, part)
    return mod.strings
  } catch {
    return en
  }
}
