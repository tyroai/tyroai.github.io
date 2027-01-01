import "@/lib/i18n/selfService"
import { fold } from "@/lib/fold"

export const ADVANCE_LOCATIONS = [
  "ADANA",
  "ANKARA",
  "BALIKESİR",
  "DİĞER",
  "EDİRNE",
  "GAZİANTEP",
  "İSTANBUL",
  "İZMİR",
  "MARDİN",
  "MERSİN",
  "ŞANLIURFA",
  "TRABZON",
]

export const OTHER_LOCATION = "DİĞER"

const BY_FOLD = new Map(ADVANCE_LOCATIONS.map((code) => [fold(code), code]))

export function matchLocation(text) {
  if (text == null) return null
  const first = String(text).split(/[,;]/)[0]
  return BY_FOLD.get(fold(first)) ?? null
}

export function locationLabel(t, code) {
  if (!code) return ""
  if (code === OTHER_LOCATION) return t("selfService.advance.location.other")
  return String(code)
    .toLocaleLowerCase("tr")
    .replace(/(^|[\s-])(\S)/g, (_, sep, ch) => sep + ch.toLocaleUpperCase("tr"))
}
