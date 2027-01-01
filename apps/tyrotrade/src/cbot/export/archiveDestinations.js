import { ref } from "@/cbot/lib/xlsxCharts"
import { countryLayout, countrySnapshot, countryWeeks, pickCodes } from "@/cbot/modules/exportSales/countryLogic"
import { longMy, shortMy } from "./archiveModel"
import { BLUE_BAND, BLUE_HEAD, BOX, INK, MUTED, SIGNED, col } from "./archiveStyle"

const REGION_EN = {
  asia: "Asia & Oceania",
  americas: "Americas",
  eu: "European Union & UK",
  africa: "Africa & Middle East",
  europe: "Other Europe & former USSR",
}
const MILLION = 1_000_000
const CHART_COUNTRIES = 13
const YEARS = 6

const lastWeek = (m) => (m.countries ? (countryWeeks(m.countries, m.current)[0] ?? null) : null)

function title(ws, text, note) {
  ws.getCell("A1").value = text
  ws.getCell("A1").font = { bold: true, size: 13, color: { argb: INK } }
  ws.getCell("A2").value = note
  ws.getCell("A2").font = { italic: true, size: 9, color: { argb: MUTED } }
}

function headRow(ws, r, from, labels) {
  labels.forEach((label, i) => {
    const c = ws.getCell(r, from + i)
    c.value = label
    c.font = { bold: true }
    c.fill = BLUE_HEAD
    c.border = BOX
    c.alignment = { horizontal: i ? "right" : "left", vertical: "middle", wrapText: true }
  })
}

export function commitmentsSheet(wb, m) {
  const week = lastWeek(m)
  const snap = week && countrySnapshot(m.countries, { my: m.current, week, metric: "commitments" })
  if (!snap) return null
  const sheet = "Export Sales by Destination"
  const ws = wb.addWorksheet(sheet, { views: [{ state: "frozen", ySplit: 4 }] })
  title(ws, `U.S. ${m.name} Total Commitments by Destination (MT) · Week ${week}`,
    "USDA FAS Export Sales · accumulated exports + outstanding sales, same marketing week in both seasons.")
  headRow(ws, 4, 1, ["Destination", `${longMy(m.current - 1)} Total`, `${longMy(m.current)} Total`, "Difference"])
  let r = 5
  const write = (label, last, now, { bold, fill } = {}) => {
    const row = ws.getRow(r)
    row.getCell(1).value = label
    row.getCell(2).value = last
    row.getCell(3).value = now
    const value = (v) => v?.result ?? v ?? 0
    row.getCell(4).value = { formula: `C${r}-B${r}`, result: value(now) - value(last) }
    for (let c = 1; c <= 4; c++) {
      const cell = row.getCell(c)
      cell.border = BOX
      if (bold) cell.font = { bold: true }
      if (fill) cell.fill = fill
      if (c > 1) cell.numFmt = c === 4 ? SIGNED : "#,##0"
    }
    return r++
  }
  const sum = (c, rows, result) => ({ formula: rows.length ? rows.map((n) => (Array.isArray(n) ? `SUM(${c}${n[0]}:${c}${n[1]})` : `${c}${n}`)).join("+") : "0", result })
  const rowOf = new Map()
  const regionRows = []
  for (const g of countryLayout(snap, pickCodes(snap, "all")).regions) {
    const span = [[r + 1, r + g.rows.length]]
    regionRows.push(write(REGION_EN[g.id], sum("B", span, g.total.lastYear), sum("C", span, g.total.current), { bold: true, fill: BLUE_HEAD }))
    for (const c of g.rows) {
      const n = write(c.name, c.lastYear, c.current)
      ws.getCell(n, 1).alignment = { indent: 1 }
      rowOf.set(c.code, n)
    }
  }
  const known = write("Total known", sum("B", regionRows, snap.known.lastYear), sum("C", regionRows, snap.known.current), { bold: true })
  const unknown = write("Total unknown", snap.unknown.lastYear, snap.unknown.current, { bold: true })
  write("Total known + unknown", sum("B", [known, unknown], snap.total.lastYear), sum("C", [known, unknown], snap.total.current), { bold: true, fill: BLUE_BAND })
  ;[30, 18, 18, 16, 4, 20, 16, 16].forEach((w, i) => (ws.getColumn(i + 1).width = w))

  const top = snap.rows.slice(0, CHART_COUNTRIES)
  if (!top.length) return null
  headRow(ws, 4, 6, ["Country", `${shortMy(m.current - 1)} MMT`, `${shortMy(m.current)} MMT`])
  top.forEach((c, i) => {
    const n = 5 + i
    ws.getCell(n, 6).value = { formula: `A${rowOf.get(c.code)}`, result: c.name }
    ws.getCell(n, 7).value = { formula: `B${rowOf.get(c.code)}/${MILLION}`, result: (c.lastYear ?? 0) / MILLION }
    ws.getCell(n, 8).value = { formula: `C${rowOf.get(c.code)}/${MILLION}`, result: c.current / MILLION }
    for (let k = 6; k <= 8; k++) {
      ws.getCell(n, k).border = BOX
      if (k > 6) ws.getCell(n, k).numFmt = "0.00"
    }
  })
  const end = 4 + top.length
  const line = (c, name, values, color) => ({ name, nameRef: ref(sheet, `${c}4`), ref: ref(sheet, `${c}5`, `${c}${end}`), values, color })
  return {
    sheet,
    type: "bar",
    title: `U.S. ${m.name} Export Commitments by Destination (MMT)`,
    subtitle: `Week ${week}: ${shortMy(m.current)} vs ${shortMy(m.current - 1)}`,
    cats: top.map((c) => c.name),
    catRef: ref(sheet, "F5", `F${end}`),
    format: "0.00",
    axisFormat: "0",
    series: [
      line("G", `${shortMy(m.current - 1)} MMT`, top.map((c) => (c.lastYear ?? 0) / MILLION), "A6A6A6"),
      line("H", `${shortMy(m.current)} MMT`, top.map((c) => c.current / MILLION), "2E75B6"),
    ],
    from: { col: 9, row: 3 },
    to: { col: 21, row: 28 },
  }
}

export function sixYearSheet(wb, m) {
  const week = lastWeek(m)
  if (!week) return
  const years = Array.from({ length: YEARS }, (_, i) => m.current - i)
  const read = (my, metric) => countrySnapshot(m.countries, { my, week, metric })
  const blocks = years.map((my) => ({ my, accumulated: read(my, "accumulated"), commitments: read(my, "commitments") })).filter((b) => b.commitments)
  const names = new Map()
  for (const b of blocks) for (const c of b.commitments.rows) if (c.current) names.set(c.code, c.name)
  const of = (snap) => new Map([...snap.rows.map((c) => [c.code, c.current])])
  const maps = blocks.map((b) => ({ my: b.my, accumulated: of(b.accumulated), commitments: of(b.commitments), unknown: b.commitments.unknown.current, shipped: b.accumulated.unknown.current }))
  const order = [...names].sort(([a], [b]) => (maps[0].commitments.get(b) ?? 0) - (maps[0].commitments.get(a) ?? 0) || names.get(a).localeCompare(names.get(b)))
  const ws = wb.addWorksheet("6 Year Exports", { views: [{ state: "frozen", xSplit: 1, ySplit: 5 }] })
  title(ws, `U.S. ${m.name} Exports by Destination · ${blocks.length} seasons at week ${week} (MT)`,
    "USDA FAS Export Sales · same marketing week in every season. 5-year average = previous five seasons.")
  const first = 6
  const total = first + order.length + 1
  const five = blocks.length === YEARS
  const avgCol = 2 + blocks.length * 2
  headRow(ws, 5, 1, ["Destination"])
  ws.getColumn(1).width = 28
  maps.forEach((b, i) => {
    const c = 2 + i * 2
    ws.mergeCells(4, c, 4, c + 1)
    const head = ws.getCell(4, c)
    head.value = longMy(b.my)
    head.font = { bold: true }
    head.fill = BLUE_BAND
    head.alignment = { horizontal: "center" }
    headRow(ws, 5, c, ["", ""])
    ;["Accumulated Exports", "Total Commitments"].forEach((label, k) => {
      ws.getCell(5, c + k).value = label
      ws.getCell(5, c + k).alignment = { horizontal: "right", vertical: "middle", wrapText: true }
      ws.getColumn(c + k).width = 15
    })
  })
  ws.getRow(5).height = 32
  if (five) headRow(ws, 5, avgCol, ["", "", ""])
  if (five) {
    ;["5-Year Average (exports so far)", "Difference", "% of 5-Year Average"].forEach((label, k) => {
      ws.getCell(5, avgCol + k).value = label
      ws.getColumn(avgCol + k).width = 17
    })
  }
  const line = (n, label, values, bold) => {
    ws.getCell(n, 1).value = label
    values.forEach((v, i) => (ws.getCell(n, 2 + i).value = v))
    if (five) {
      const plain = values.map((v) => v?.result ?? v)
      const back = [1, 2, 3, 4, 5].map((k) => plain[k * 2])
      const avg = back.reduce((a, b) => a + b, 0) / 5
      const a = col(avgCol)
      ws.getCell(n, avgCol).value = { formula: `AVERAGE(${[1, 2, 3, 4, 5].map((k) => `${col(2 + k * 2)}${n}`).join(",")})`, result: avg }
      ws.getCell(n, avgCol + 1).value = { formula: `B${n}-${a}${n}`, result: plain[0] - avg }
      ws.getCell(n, avgCol + 2).value = { formula: `IF(${a}${n}=0,"",B${n}/${a}${n})`, result: avg ? plain[0] / avg : "" }
    }
    for (let c = 1; c < avgCol + (five ? 3 : 0); c++) {
      const cell = ws.getCell(n, c)
      cell.border = BOX
      if (bold) cell.font = { bold: true }
      if (c > 1) cell.numFmt = c === avgCol + 1 ? SIGNED : c === avgCol + 2 ? "0%" : "#,##0"
    }
  }
  order.forEach(([code, name], i) => line(first + i, name, maps.flatMap((b) => [b.accumulated.get(code) ?? 0, b.commitments.get(code) ?? 0])))
  line(total - 1, "Unknown destinations", maps.flatMap((b) => [b.shipped, b.unknown]))
  line(total, "Total", blocks.flatMap((b, i) =>
    [b.accumulated, b.commitments].map((snap, k) => ({ formula: `SUM(${col(2 + i * 2 + k)}${first}:${col(2 + i * 2 + k)}${total - 1})`, result: snap.total.current }))), true)
}
