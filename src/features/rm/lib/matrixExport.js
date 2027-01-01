
const sum = (list) => list.reduce((s, h) => s + (h || 0), 0)
const round = (h) => Math.round(h * 10) / 10
const cell = (h) => (h ? round(h) : "")
const bold = (v) => (v === "" ? "" : { v, fmt: "head" })

export function matrixSheet({ groups, cols, head, colLabel, total, name }) {
  const labels = cols.map(colLabel)
  const rows = [[head, ...labels, total]]
  for (const g of groups) {
    const top = g.totals ?? g.cells.map((c) => c.h)
    rows.push([g.label, ...top.map(cell), round(sum(top))].map(bold))
    for (const r of g.rows) {
      const hs = r.cells.map((c) => c.h)
      rows.push([`   ${r.label}`, ...hs.map(cell), round(sum(hs))])
    }
  }
  const widths = [40, ...labels.map((l) => Math.max(9, String(l).length + 2)), 10]
  return { name, rows, widths, freezeCols: 1 }
}

export function matrixFileName(today) {
  const d = new Date(today * 864e5).toISOString().slice(0, 10)
  return `tyroProject_Matris_${d}.xlsx`
}
