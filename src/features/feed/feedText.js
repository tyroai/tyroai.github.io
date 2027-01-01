
export function hashtag(label, locale) {
  const words = String(label ?? "")
    .trim()
    .split(/\s+/)
  return `#${words.map((w, i) => (i === 0 ? w : w.charAt(0).toLocaleUpperCase(locale) + w.slice(1))).join("")}`
}

export function celebrationWhen(t, person, kind) {
  if (kind === "joiner") {
    const n = person.agoDays
    if (n === 0) return t("feed.cel.joinedToday")
    if (n === 1) return t("feed.cel.joinedYesterday")
    return t("feed.cel.joinedAgo", { count: n })
  }
  const n = person.inDays
  const when =
    n === 0
      ? t("feed.cel.today")
      : n === 1
        ? t("feed.cel.tomorrow")
        : t("feed.cel.inDays", { count: n })
  return kind === "anniversary" ? `${t("feed.cel.years", { count: person.years })} · ${when}` : when
}
