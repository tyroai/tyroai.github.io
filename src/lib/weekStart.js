export const FIRST_DAY = { en: 0, tr: 1, ru: 1, ar: 6 }

export function firstDayOfWeek(locale) {
  return FIRST_DAY[locale] ?? 1
}

export function endOfNextWeek(from, locale) {
  const start = new Date(from)
  start.setHours(0, 0, 0, 0)
  const first = firstDayOfWeek(locale)
  const back = (start.getDay() - first + 7) % 7
  const end = new Date(start)
  end.setDate(start.getDate() - back + 13)
  end.setHours(23, 59, 59, 999)
  return end
}
