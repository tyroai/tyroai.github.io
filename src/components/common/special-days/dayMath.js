export function parseIso(iso) {
  const [y, m, d] = iso.split("-").map(Number)
  return new Date(y, m - 1, d)
}

export function gridKey(iso) {
  const [y, m, d] = iso.split("-").map(Number)
  return `${y}-${m - 1}-${d}`
}

export function gridKeyOf(date) {
  return `${date.getFullYear()}-${date.getMonth()}-${date.getDate()}`
}

export function daysBetween(fromIso, toIso) {
  return Math.round((parseIso(toIso) - parseIso(fromIso)) / 86400000)
}

export function relativeDay(offset, t) {
  if (offset === 0) return t("special.today")
  if (offset === 1) return t("special.tomorrow")
  if (offset > 1) return t("special.daysLeft", { n: offset })
  if (offset === -1) return t("special.yesterday")
  return t("special.daysAgo", { n: -offset })
}

export function countdownLabel(entry, todayIso, t) {
  if (entry.dates.includes(todayIso)) return t("special.today")
  const left = daysBetween(todayIso, entry.from)
  return left > 0 ? relativeDay(left, t) : null
}

export function peopleOn(people, offset, windowDays) {
  if (offset < 0 || offset > windowDays) return null
  const on = people.filter((p) => p.inDays === offset)
  return {
    birthday: on.filter((p) => p.kind === "birthday"),
    anniversary: on.filter((p) => p.kind === "anniversary"),
    joiner: on.filter((p) => p.kind === "joiner"),
  }
}
