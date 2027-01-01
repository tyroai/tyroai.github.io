import { formatNumber } from "@/freight/lib/format"
import { monthDay, monthDaySpan } from "./format"

const DASH = "—"

export const countryName = (t, cc) => t(`cbot.calendar.country.${cc.toLowerCase()}`, cc)

export const seasonName = (t, season) => (season ? t(`cbot.calendar.season.${season}`, season) : "")

export const percent = (t, n) => (n == null ? DASH : t("cbot.calendar.pct", { v: formatNumber(n, Number.isInteger(n) ? 0 : 1) }))

const span = (locale, win) => (win ? monthDaySpan(locale, win.begin, win.end) : DASH)

const WORLD_COLUMNS = ["country", "season", "plant", "mid", "harvest", "seasonShare", "globalShare"]

export function worldColumns(t, rankingPeriod) {
  return WORLD_COLUMNS.map((key) => ({
    key,
    label: t(`cbot.calendar.world.col.${key}`, { period: rankingPeriod ?? DASH }),
    align: key.endsWith("Share") ? "right" : undefined,
  }))
}

export function worldTableRows(countries, t, locale) {
  return countries.flatMap((c) =>
    c.seasons.map((s, i) => [
      countryName(t, c.cc),
      seasonName(t, s.season) || DASH,
      span(locale, s.plant),
      span(locale, s.mid),
      span(locale, s.harvest),
      percent(t, s.share),
      i === 0 ? percent(t, c.globalShare) : "",
    ]),
  )
}

const UPCOMING_COLUMNS = ["date", "inDays", "country", "season", "event"]

export function upcomingColumns(t) {
  return UPCOMING_COLUMNS.map((key) => ({
    key,
    label: t(`cbot.calendar.next.col.${key}`),
    align: key === "inDays" ? "right" : undefined,
  }))
}

export function upcomingRows(events, t, locale) {
  return events.map((e) => [
    `≈ ${monthDay(locale, e.date)}`,
    e.inDays === 0 ? t("cbot.calendar.next.today") : t("cbot.calendar.next.inDays", { n: e.inDays }),
    countryName(t, e.cc),
    seasonName(t, e.season) || DASH,
    t(`cbot.calendar.next.event.${e.stage}.${e.edge}`),
  ])
}
