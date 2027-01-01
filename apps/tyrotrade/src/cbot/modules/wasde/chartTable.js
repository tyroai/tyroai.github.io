import { formatDate } from "@/freight/lib/format"

export function chartTable({ mode, data, stats, labels, fmt, decimals }) {
  if (mode === "revisions") {
    return {
      columns: [{ label: labels.release }, { label: labels.value, align: "right" }],
      rows: data.map((d) => [formatDate(d.label), fmt.num(d.value, decimals)]),
    }
  }
  const rows = data.map((d) => [d.label, fmt.num(d.value, decimals), labels.flag(d.flag)])
  for (const item of statItems(stats)) rows.push([labels.stat(item.key, item.stat), fmt.num(item.stat.value, decimals), ""])
  return {
    columns: [{ label: labels.season }, { label: labels.value, align: "right" }, { label: labels.status }],
    rows,
  }
}

export function statItems(stats) {
  if (!stats) return []
  return [
    { key: "avg5", stat: stats.avg5 },
    { key: "avg10", stat: stats.avg10 },
    { key: "min", stat: stats.min },
    { key: "max", stat: stats.max },
  ].filter((x) => x.stat)
}
