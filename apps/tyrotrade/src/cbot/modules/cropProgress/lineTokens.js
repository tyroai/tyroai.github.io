import { SERIES_TOKENS } from "@/components/chat/chartTokens"

export const LINE_COLORS = [SERIES_TOKENS[0], SERIES_TOKENS[1], "var(--muted-foreground)"]

export const LINE_KINDS = ["line", "line", "dash"]

export const LINE_VARS = LINE_COLORS.map((c) => c.slice(4, -1))

export const BAR_SLOTS = [
  { key: "now", col: "cbot.cropProgress.col.thisWeek", color: LINE_COLORS[0], cssVar: LINE_VARS[0] },
  { key: "previous", col: "cbot.cropProgress.col.lastWeek", color: LINE_COLORS[2], cssVar: LINE_VARS[2] },
  { key: "lastYear", col: "cbot.cropProgress.col.lastYear", color: LINE_COLORS[1], cssVar: LINE_VARS[1] },
]

export const conditionLegend = (t) => ({
  keys: BAR_SLOTS.map((s) => ({ label: t(s.col), color: s.color })),
  png: BAR_SLOTS.map((s) => ({ label: t(s.col), cssVar: s.cssVar })),
})

export function seasonLegend(year, fmt) {
  const names = {
    thisYear: fmt.cropYear(year),
    lastYear: fmt.cropYear(year - 1),
    average: fmt.t("cbot.cropProgress.legend.average", { from: year - 5, to: year - 1 }),
  }
  const order = [names.thisYear, names.lastYear, names.average]
  return {
    names,
    png: order.map((label, i) => ({ label, cssVar: LINE_VARS[i] })),
    keys: order.map((label, i) => ({ label, color: LINE_COLORS[i], kind: LINE_KINDS[i] })),
  }
}
