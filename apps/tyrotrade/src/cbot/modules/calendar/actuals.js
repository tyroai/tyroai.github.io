import { latestRow, reportTable, stateRow } from "../cropProgress/cropData"
import { STAGES } from "./model"

export function actualsFor(cp, cropId) {
  if (!cp) return null
  const national = {}
  const states = new Map()
  for (const stage of STAGES) {
    const key = `${cropId}:${stage}`
    const series = cp.national?.[key]
    const last = series ? latestRow(series) : null
    national[stage] = last?.value != null ? { value: last.value, period: last.period } : null
    const table = reportTable(cp, key)
    for (const raw of table?.states ?? []) {
      const row = stateRow(raw)
      if (row.value == null) continue
      const entry = states.get(row.name) ?? {}
      entry[stage] = { value: row.value, period: table.period }
      states.set(row.name, entry)
    }
  }
  return { national, states }
}
