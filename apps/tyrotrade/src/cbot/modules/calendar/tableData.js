import { monthDay, monthDaySpan } from "./format"
import { STAGES } from "./model"

export function tableRows(rows, t, locale) {
  return rows.flatMap((row) =>
    STAGES.map((stage) => {
      const w = row[stage]
      return [
        row.state,
        t(`cbot.calendar.stage.${stage}`),
        monthDay(locale, w.begin),
        monthDaySpan(locale, w.activeStart, w.activeEnd),
        monthDay(locale, w.end),
      ]
    }),
  )
}

const COLUMNS = [
  { key: "state" },
  { key: "stage" },
  { key: "begin", term: "calendarBegin" },
  { key: "active", term: "calendarActive" },
  { key: "end", term: "calendarEnd" },
]

export function tableColumns(t) {
  return COLUMNS.map(({ key, term }) => ({ key, term, label: t(`cbot.calendar.col.${key}`) }))
}
