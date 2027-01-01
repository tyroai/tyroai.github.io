import { useLocale } from "@/hooks/useLocale"
import { getNumberFormat, pluralKey } from "@/lib/intl-cache"

export function useGreetingHeading(greeting, celebration) {
  const { t, locale } = useLocale()
  if (celebration?.birthday) return t("myspace.cel.greet.birthday")
  const years = celebration?.anniversary?.years
  if (Number.isFinite(years))
    return t(pluralKey("myspace.cel.greet.years", locale, years), {
      n: getNumberFormat(locale).format(years),
    })
  return t(greeting)
}
