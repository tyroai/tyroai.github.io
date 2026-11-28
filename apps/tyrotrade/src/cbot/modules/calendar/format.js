// Ay ve gün adları uygulama diliyle Intl'den gelir (sabit liste yok). Biçimlendirici dil başına
// bir kez kurulur; dil bağımsız `locale` çağrıda verilir, modül düzeyinde okunmaz.
import { localeToDateNameIntl } from "@/lib/numberLocale"
import { dayIndex } from "./windows"

const cache = new Map()

function formatters(appLocale) {
  const tag = localeToDateNameIntl(appLocale)
  let f = cache.get(tag)
  if (!f) {
    f = {
      month: new Intl.DateTimeFormat(tag, { month: "short" }),
      day: new Intl.DateTimeFormat(tag, { month: "short", day: "numeric" }),
    }
    cache.set(tag, f)
  }
  return f
}

// 2001 artık yıl değildir; yıl bilgisi çıktıda görünmez, yalnız ay ve gün biçimlenir.
const sample = (month, day = 1) => new Date(2001, month, day)

/** On iki kısa ay adı: "Oca" … "Ara" / "Jan" … "Dec". */
export function monthLabels(appLocale) {
  const { month } = formatters(appLocale)
  return Array.from({ length: 12 }, (_, m) => month.format(sample(m)))
}

/** `"04-19"` → "19 Nis" / "Apr 19"; eksik ya da geçersizse "—". */
export function monthDay(appLocale, mmdd) {
  if (dayIndex(mmdd) === null) return "—"
  const [m, d] = mmdd.split("-").map(Number)
  return formatters(appLocale).day.format(sample(m - 1, d))
}

/** İki tarihi aralık olarak yazar; ikisi de yoksa tek "—". */
export function monthDaySpan(appLocale, from, to) {
  if (dayIndex(from) === null && dayIndex(to) === null) return "—"
  return `${monthDay(appLocale, from)} – ${monthDay(appLocale, to)}`
}
