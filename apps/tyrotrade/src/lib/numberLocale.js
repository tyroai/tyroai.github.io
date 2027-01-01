
const DEFAULT = "tr-TR"

export function localeToIntl(locale) {
  switch (locale) {
    case "tr":
      return "tr-TR"
    case "en":
      return "en-US"
    case "ru":
      return "ru-RU"
    case "ar":
      return "en-US"
    default:
      return DEFAULT
  }
}

export function localeToDateNameIntl(locale) {
  return locale === "ar" ? "ar-u-nu-latn" : localeToIntl(locale)
}

const DEFAULT_APP = "tr"

let currentApp = DEFAULT_APP
let current = DEFAULT
let currentDateNames = localeToDateNameIntl(DEFAULT_APP)

export function setNumberLocale(locale) {
  currentApp = locale
  current = localeToIntl(locale)
  currentDateNames = localeToDateNameIntl(locale)
}

export function getNumberLocale() {
  return current
}

export function getDateNameLocale() {
  return currentDateNames
}

export function getAppLocale() {
  return currentApp
}
