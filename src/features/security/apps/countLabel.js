import { getNumberFormat, pluralKey } from "@/lib/intl-cache"

export const countLabel = (t, locale, base, n) =>
  t(pluralKey(base, locale, n), { n: getNumberFormat(locale).format(n) })
