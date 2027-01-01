import { formatDate } from "@/freight/lib/format"
import { CHART_GROUPS } from "./logic"
import { GROUP_TERM } from "./terms"

export const chartKey = (t) =>
  CHART_GROUPS.map((id, i) => ({ id, label: t(`cbot.cot.group.${id}`), term: GROUP_TERM[id], cssVar: `--series-${i + 1}` }))

export function chartSummary(snapshot, range, fmt, t) {
  const net = Object.fromEntries(snapshot.groups.map((g) => [g.id, g.net]))
  return t("cbot.cot.chartSummary", {
    unit: t("cbot.cot.unit"),
    range: t(`cbot.cot.range.${range}`),
    date: formatDate(snapshot.period),
    list: chartKey(t)
      .map(({ id, label }) => `${label} ${fmt.int(net[id])}`)
      .join("; "),
  })
}
