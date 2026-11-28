import { monthDay, monthDaySpan } from "./format"
import { STAGES } from "./model"

/**
 * Tablo satırları: eyalet başına iki satır (ekim, hasat). Ekran tablosu ve PNG aynı diziyi
 * kullanır; eksik tarih "—" gelir, boş ya da 0 değil.
 */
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

// `term`: başlıkta açıklanacak terim (cbot.term.<kimlik>); PNG yalnız `label`'ı kullanır.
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
