import { useCallback, useMemo, useState } from "react"
import { lastWeekOf, seasonLines, seasonSeries, seasonsOf } from "./seasons"

export function useSeasonChart(rows, read, { avgLabel, avg3Label, lastYearLabel }) {
  const seasons = useMemo(() => seasonsOf(rows), [rows])
  const [picked, setPicked] = useState(null)
  const [hidden, setHidden] = useState(() => new Set())
  const my = seasons.includes(picked) ? picked : (seasons[0] ?? null)
  const toggle = useCallback(
    (key) =>
      setHidden((prev) => {
        const next = new Set(prev)
        if (next.has(key)) next.delete(key)
        else next.add(key)
        return next
      }),
    [],
  )
  const lines = useMemo(
    () => (my === null ? [] : seasonLines(my, { avgLabel, avg3Label, lastYearLabel })),
    [my, avgLabel, avg3Label, lastYearLabel],
  )
  const data = useMemo(() => (my === null ? [] : seasonSeries(read, my, lastWeekOf(rows, my))), [read, rows, my])
  const visible = lines.filter((l) => l.fixed || !hidden.has(l.key))
  return { seasons, my, setMy: setPicked, hidden, toggle, lines, visible, data }
}
