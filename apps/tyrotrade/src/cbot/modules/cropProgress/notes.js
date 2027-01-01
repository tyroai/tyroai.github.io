import { formatDate } from "@/freight/lib/format"
import { lastYearGaps, tableHasMissing } from "./cropData"

export function stateNotes(table, condition, t) {
  return [
    condition ? t("cbot.cropProgress.note.stateCondition") : null,
    tableHasMissing(table) ? t("cbot.cropProgress.note.missing") : null,
  ].filter(Boolean)
}

const BREAK_DAYS = 10

export function seasonBreakNote(age, released, t) {
  return age != null && age > BREAK_DAYS ? t("cbot.cropProgress.note.seasonBreak", { date: formatDate(released) }) : null
}

export function gapNote(season, year, t) {
  const gaps = lastYearGaps(season, year)
  if (!gaps.length) return null
  const day = (iso) => formatDate(iso)
  return t("cbot.cropProgress.note.gap", {
    n: gaps.reduce((sum, g) => sum + g.n, 0),
    ranges: gaps.map((g) => (g.from === g.to ? day(g.from) : `${day(g.from)} – ${day(g.to)}`)).join("; "),
  })
}
