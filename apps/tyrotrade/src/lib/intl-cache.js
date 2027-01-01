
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
