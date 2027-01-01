
const formatters = new Map()

const BCP47 = {
  tr: "tr-TR",
  en: "en-US",
  ru: "ru-RU",
  ar: "ar-SA",
}

export function bcp47(locale) {
  return BCP47[locale] || "en-US"
}

export function getDateTimeFormat(locale, options) {
  const key = locale + "|" + JSON.stringify(options)
  let f = formatters.get(key)
  if (!f) {
    f = new Intl.DateTimeFormat(bcp47(locale), options)
    formatters.set(key, f)
  }
  return f
}

const numberFormats = new Map()

export function getNumberFormat(locale, options = {}) {
  const key = locale + "|" + JSON.stringify(options)
  let f = numberFormats.get(key)
  if (!f) {
    f = new Intl.NumberFormat(bcp47(locale), options)
    numberFormats.set(key, f)
  }
  return f
}

const pluralRuleSets = new Map()

export function pluralRules(locale) {
  let r = pluralRuleSets.get(locale)
  if (!r) {
    r = new Intl.PluralRules(bcp47(locale))
    pluralRuleSets.set(locale, r)
  }
  return r
}

export function pluralKey(base, locale, count) {
  return `${base}.${pluralRules(locale).select(Number(count) || 0)}`
}

export function formatCount(locale, n) {
  return Number.isFinite(n) ? getNumberFormat(locale).format(n) : n
}
