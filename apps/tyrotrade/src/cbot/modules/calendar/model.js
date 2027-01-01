import { dayIndex, inWindow } from "./windows"

export const STAGES = ["planted", "harvested"]
const STAGE_PREFIX = { planted: "plant", harvested: "harvest" }

export function cropsFor(data, product) {
  return (data?.crops ?? []).filter((crop) => crop.product === product)
}

function windowOf(row, col, stage) {
  const p = STAGE_PREFIX[stage]
  return {
    begin: row[col[`${p}Begin`]] ?? null,
    activeStart: row[col[`${p}ActiveStart`]] ?? null,
    activeEnd: row[col[`${p}ActiveEnd`]] ?? null,
    end: row[col[`${p}End`]] ?? null,
  }
}

export function buildRows(data, crop) {
  const col = Object.fromEntries(data.columns.map((name, i) => [name, i]))
  return crop.rows
    .map((row) => ({
      state: row[col.state],
      acres: row[col.acres] ?? null,
      planted: windowOf(row, col, "planted"),
      harvested: windowOf(row, col, "harvested"),
    }))
    .sort((a, b) => (b.acres ?? -1) - (a.acres ?? -1) || a.state.localeCompare(b.state))
}

export function filterRows(rows, query) {
  const q = query.trim().toLowerCase()
  return q ? rows.filter((row) => row.state.toLowerCase().includes(q)) : rows
}

export function isInside(win, index) {
  return inWindow(index, dayIndex(win.begin), dayIndex(win.end))
}

export function isMostActive(win, index) {
  return inWindow(index, dayIndex(win.activeStart), dayIndex(win.activeEnd))
}

export function hasWindow(win) {
  return dayIndex(win.begin) !== null && dayIndex(win.end) !== null
}

export function countToday(rows, stage, index) {
  const known = rows.filter((row) => hasWindow(row[stage]))
  return {
    inside: known.filter((row) => isInside(row[stage], index)).length,
    mostActive: known.filter((row) => isMostActive(row[stage], index)).length,
    total: known.length,
  }
}
