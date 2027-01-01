import { YEAR_DAYS, dayIndex, dayIndexOfDate } from "./windows"

export const HORIZON_DAYS = 30
const STAGES = ["plant", "harvest"]

export function daysUntil(mmdd, todayIndex) {
  const target = dayIndex(mmdd)
  if (target === null || todayIndex == null) return null
  return (target - todayIndex + YEAR_DAYS) % YEAR_DAYS
}

export function upcomingEvents(countries, today, horizon = HORIZON_DAYS) {
  const todayIndex = dayIndexOfDate(today)
  const events = []
  countries.forEach((country, ci) => {
    for (const season of country.seasons) {
      for (const stage of STAGES) {
        const win = season[stage]
        if (!win) continue
        for (const edge of ["start", "end"]) {
          const date = edge === "start" ? win.begin : win.end
          const inDays = daysUntil(date, todayIndex)
          if (inDays === null || inDays > horizon) continue
          events.push({ cc: country.cc, season: season.season, stage, edge, date, inDays, order: ci })
        }
      }
    }
  })
  const stageOrder = (e) => STAGES.indexOf(e.stage) * 2 + (e.edge === "start" ? 0 : 1)
  return events.sort((a, b) => a.inDays - b.inDays || a.order - b.order || stageOrder(a) - stageOrder(b))
}
