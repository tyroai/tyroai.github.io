import { average, buildArchiveModel, longMy, shortMy } from "./archiveModel"
import { commitmentsSheet, sixYearSheet } from "./archiveDestinations"
import { BLUE_BAND, BLUE_HEAD, BOX, INK, MUTED, SIGNED, col } from "./archiveStyle"
import { addCharts, ref } from "@/cbot/lib/xlsxCharts"


const WEEKS = 53
const MILLION = 1_000_000
const LINE = { prev2: "00B0F0", prev1: "00B050", avg3: "1F3864", avg5: "2E75B6", current: "FF0000" }

const at = (map, my, week) => map.get(my)?.[week - 1] ?? null
const mmt = (v) => (typeof v === "number" ? v / MILLION : null)

function writeBlock(ws, top, { title, map, seasons, current, chartTitle, week, sheet }) {
  ws.getCell(top, 1).value = title
  ws.getCell(top, 1).font = { bold: true, size: 12, color: { argb: INK } }
  const head = top + 1
  const header = (r) => {
    ws.getCell(r, 1).value = "Row Labels"
    for (let w = 1; w <= WEEKS; w++) ws.getCell(r, w + 1).value = w
    ws.getRow(r).eachCell((c) => {
      c.font = { bold: true, size: 9 }
      c.fill = BLUE_HEAD
      c.alignment = { horizontal: c.col === 1 ? "left" : "right" }
    })
  }
  header(head)
  const rowOf = new Map()
  seasons.forEach((my, i) => {
    const r = head + 1 + i
    rowOf.set(my, r)
    ws.getCell(r, 1).value = shortMy(my)
    ws.getCell(r, 1).font = { bold: true }
    for (let w = 1; w <= WEEKS; w++) {
      const v = at(map, my, w)
      if (v != null) ws.getCell(r, w + 1).value = v
    }
  })
  const avgRow = (r, label, n) => {
    const prev = Array.from({ length: n }, (_, k) => current - 1 - k).filter((my) => rowOf.has(my))
    ws.getCell(r, 1).value = label
    ws.getCell(r, 1).font = { bold: true }
    const out = []
    for (let w = 1; w <= WEEKS; w++) {
      const result = prev.length === n ? average(prev.map((my) => at(map, my, w))) : null
      out.push(result)
      if (result == null) continue
      const cells = prev.map((my) => `${col(w + 1)}${rowOf.get(my)}`).join(",")
      ws.getCell(r, w + 1).value = { formula: `AVERAGE(${cells})`, result }
      ws.getCell(r, w + 1).numFmt = "#,##0"
    }
    return out
  }
  const raw3 = head + 1 + seasons.length
  const avg3 = avgRow(raw3, "3-Year Average", 3)
  const avg5 = avgRow(raw3 + 1, "5-Year Average", 5)
  for (let r = head + 1; r < raw3; r++) ws.getRow(r).eachCell((c) => c.col > 1 && (c.numFmt = "#,##0"))

  const mt = raw3 + 4
  header(mt)
  ws.getCell(mt, 1).value = null
  const lines = [
    { key: "prev2", my: current - 2 },
    { key: "prev1", my: current - 1 },
    { key: "avg3", label: "3-Year Average", src: raw3, values: avg3 },
    { key: "avg5", label: "5-Year Average", src: raw3 + 1, values: avg5 },
    { key: "current", my: current },
  ].filter((l) => l.src || rowOf.has(l.my))
  const series = lines.map((l, i) => {
    const r = mt + 1 + i
    const src = l.src ?? rowOf.get(l.my)
    const values = l.values ?? Array.from({ length: WEEKS }, (_, k) => at(map, l.my, k + 1))
    ws.getCell(r, 1).value = l.label ?? shortMy(l.my)
    ws.getCell(r, 1).font = { bold: true }
    values.forEach((v, k) => {
      if (v == null) return
      ws.getCell(r, k + 2).value = { formula: `${col(k + 2)}${src}/${MILLION}`, result: v / MILLION }
      ws.getCell(r, k + 2).numFmt = "0.00"
    })
    return {
      name: ws.getCell(r, 1).value,
      nameRef: ref(sheet, `A${r}`),
      ref: ref(sheet, `B${r}`, `${col(WEEKS + 1)}${r}`),
      values: values.map(mmt),
      color: LINE[l.key],
      width: l.key === "current" ? 4 : 2.25,
    }
  })
  const now = at(map, current, week)
  const ly = at(map, current - 1, week)
  const chartTop = mt + lines.length + 2
  const chart = {
    sheet,
    type: "line",
    title: chartTitle,
    subtitle: now == null ? null : `${mmt(now).toFixed(2)} MMT${ly == null ? "" : `, LY: ${mmt(ly).toFixed(2)} MMT`}`,
    xTitle: "Week",
    yTitle: "MMT",
    cats: Array.from({ length: WEEKS }, (_, k) => k + 1),
    catRef: ref(sheet, `B${mt}`, `${col(WEEKS + 1)}${mt}`),
    series,
    label: now == null ? null : {
      series: series.length - 1,
      point: week - 1,
      lines: [`${mmt(now).toFixed(2)} MMT`, ly == null ? "" : `LY: ${mmt(ly).toFixed(2)} MMT`].filter(Boolean),
    },
    from: { col: 1, row: chartTop - 1 },
    to: { col: 14, row: chartTop + 24 },
  }
  return { next: chartTop + 27, chart }
}

function weeklyTable(wb, m) {
  const sheet = "Weekly Export Table"
  const ws = wb.addWorksheet(sheet, { views: [{ zoomScale: 80, state: "frozen", xSplit: 1 }] })
  ws.getColumn(1).width = 16
  for (let c = 2; c <= WEEKS + 1; c++) ws.getColumn(c).width = 11
  const { accumulated, commitments, newCrop } = m.blocks
  const charts = []
  let top = 1
  for (const block of [
    { title: `U.S. Weekly Cumulative ${m.name} Exports (MT)`, chartTitle: `U.S. Weekly Cumulative ${m.name} Exports`, ...accumulated, current: m.current },
    { title: `U.S. ${m.name} Weekly Commitments (MT) · accumulated exports + outstanding sales`, chartTitle: `U.S. ${m.name} Weekly Commitments ${shortMy(m.current)}`, ...commitments, current: m.current },
    { title: `U.S. ${m.name} Weekly Commitments New Crop (MT) · next marketing year outstanding sales`, chartTitle: `U.S. ${m.name} Weekly Commitments New Crop ${shortMy(m.current + 1)}`, ...newCrop, current: m.current + 1 },
  ]) {
    const { next, chart } = writeBlock(ws, top, { ...block, week: m.week, sheet })
    charts.push(chart)
    top = next
  }
  return charts
}

function weeklyData(wb, m) {
  const ws = wb.addWorksheet("Weekly Export Data", { views: [{ state: "frozen", ySplit: 1 }] })
  const rows = m.data.map(([date, my, week, netSales, exports, outstanding, accumulated, nextOutstanding, nextNetSales], i) => {
    const [y, mo, d] = date.split("-").map(Number)
    const sum = accumulated != null && outstanding != null ? accumulated + outstanding : null
    return [
      week, longMy(my), new Date(Date.UTC(y, mo - 1, d)), exports, accumulated, netSales, outstanding,
      sum == null ? null : { formula: `E${i + 2}+G${i + 2}`, result: sum }, nextNetSales, nextOutstanding,
    ]
  })
  const names = [
    "Week", "Marketing Year", "Week Ending", "Weekly Exports", "Accumulated Exports", "Net Sales", "Outstanding Sales",
    "Accumulated and Outstanding Export", "Net Sales Next Year", "Accumulated Outstanding Sales (Next Year)",
  ]
  ws.addTable({
    name: "WeeklyExportData",
    ref: "A1",
    headerRow: true,
    style: { theme: "TableStyleMedium4", showRowStripes: true },
    columns: names.map((name) => ({ name, filterButton: true })),
    rows,
  })
  ws.getColumn(3).numFmt = "dd.mm.yyyy"
  for (let c = 4; c <= 10; c++) ws.getColumn(c).numFmt = "#,##0"
  ;[8, 15, 12, 16, 20, 12, 18, 24, 18, 26].forEach((w, i) => (ws.getColumn(i + 1).width = w))
}

function psdSheet(wb, m) {
  const ws = wb.addWorksheet("US PSD Exports")
  ws.addRow(["Marketing Year", "United States"]).font = { bold: true }
  ws.getCell("D1").value = "USDA WASDE · U.S. exports, latest estimate per marketing year (1000 MT)"
  ws.getCell("D1").font = { italic: true, size: 9, color: { argb: MUTED } }
  const rowOf = new Map()
  for (const [my, v] of [...m.psd].sort((a, b) => a[0] - b[0])) {
    const row = ws.addRow([longMy(my), v])
    row.getCell(2).numFmt = "#,##0"
    rowOf.set(my, row.number)
  }
  ws.getColumn(1).width = 16
  ws.getColumn(2).width = 14
  return rowOf
}

function soldTable(ws, top, { title, valueLabel, rows, psdRow }) {
  ws.mergeCells(top, 2, top, 5)
  const t = ws.getCell(top, 2)
  t.value = title
  t.font = { bold: true, size: 13, color: { argb: INK } }
  t.fill = BLUE_BAND
  t.alignment = { horizontal: "center", vertical: "middle" }
  ws.getRow(top).height = 26
  const head = ws.getRow(top + 1)
  head.values = [null, "Marketing Year", valueLabel, "Total Export at the End of the Year", "Percentage of the Sales so far"]
  head.height = 32
  head.eachCell((c) => {
    c.font = { bold: true }
    c.fill = BLUE_HEAD
    c.alignment = { horizontal: "center", vertical: "middle", wrapText: true }
    c.border = BOX
  })
  rows.forEach((r, i) => {
    const n = top + 2 + i
    const row = ws.getRow(n)
    row.getCell(2).value = longMy(r.my)
    row.getCell(2).font = { bold: true }
    row.getCell(3).value = r.value / 1000
    row.getCell(3).numFmt = "#,##0"
    const target = r.target ?? r.my
    if (r.total != null && psdRow.has(target)) {
      row.getCell(4).value = { formula: `'US PSD Exports'!B${psdRow.get(target)}`, result: r.total }
      row.getCell(5).value = { formula: `C${n}/D${n}`, result: r.value / 1000 / r.total }
    }
    row.getCell(4).numFmt = "#,##0"
    row.getCell(5).numFmt = "0%"
    for (let c = 2; c <= 5; c++) row.getCell(c).border = BOX
  })
  const end = top + 1 + rows.length
  if (rows.length) {
    ws.addConditionalFormatting({
      ref: `E${top + 2}:E${end}`,
      rules: [{ type: "dataBar", minLength: 0, maxLength: 100, cfvo: [{ type: "num", value: 0 }, { type: "num", value: 1 }], color: { argb: "FF5B9BD5" } }],
    })
  }
  return end + 3
}

function soldSheet(wb, m, psdRow) {
  const ws = wb.addWorksheet("US Weekly Tables")
  ws.getCell("B1").value = `Week ${m.week} of ${longMy(m.current)} · week ending ${m.weekEnding}. Same week compared in every season; total export from US PSD Exports.`
  ws.getCell("B1").font = { italic: true, size: 9, color: { argb: MUTED } }
  ;[2, 16, 24, 22, 28].forEach((w, i) => (ws.getColumn(i + 1).width = w))
  let top = 3
  top = soldTable(ws, top, {
    title: `U.S. ${m.name} Weekly Export Sales 1000 MT · Week ${m.week}`,
    valueLabel: "Accumulated Exports + Outstanding Sales",
    rows: m.sold,
    psdRow,
  })
  soldTable(ws, top, {
    title: `U.S. ${m.name} Weekly Export Sales New Crop 1000 MT · Week ${m.week}`,
    valueLabel: "New Crop Sales (next marketing year)",
    rows: m.soldNew,
    psdRow,
  })
}

function destinationSheet(wb, m) {
  const d = m.destinations
  if (!d) return null
  const sheet = "Inspections by Destination"
  const ws = wb.addWorksheet(sheet)
  const cur = d.byMy.get(m.current) ?? new Map()
  const ly = d.byMy.get(m.current - 1) ?? new Map()
  const full = [2, 3, 4, 5, 6].map((k) => m.current - k).filter((my) => d.byMy.has(my))
  ws.getCell("A1").value = `U.S. ${m.name} Export Inspections by Destination (MT) · Week ${m.week}`
  ws.getCell("A1").font = { bold: true, size: 13, color: { argb: INK } }
  ws.getCell("A2").value = "USDA AMS export inspections (loaded cargo). Sales by destination are on the FAS Export Sales sheets."
  ws.getCell("A2").font = { italic: true, size: 9, color: { argb: MUTED } }
  const head = ws.getRow(4)
  head.values = ["Country", `${shortMy(m.current - 1)} to week ${m.week}`, `${shortMy(m.current)} to week ${m.week}`, "Difference",
    ...full.map((my) => `${shortMy(my)} total`)]
  head.eachCell((c) => {
    c.font = { bold: true }
    c.fill = BLUE_HEAD
    c.alignment = { horizontal: c.col === 1 ? "left" : "right", wrapText: true }
  })
  head.height = 30
  const ids = new Set([...cur.keys(), ...ly.keys(), ...full.flatMap((my) => [...d.byMy.get(my).keys()])])
  const rows = [...ids]
    .map((id) => ({ id, now: cur.get(id)?.toWeek ?? 0, last: ly.get(id)?.toWeek ?? 0 }))
    .filter((r) => r.now || r.last || full.some((my) => d.byMy.get(my).get(r.id)?.total))
    .sort((a, b) => b.now - a.now || b.last - a.last)
  rows.forEach((r, i) => {
    const n = 5 + i
    const row = ws.getRow(n)
    row.values = [d.names[r.id], r.last, r.now, { formula: `C${n}-B${n}`, result: r.now - r.last },
      ...full.map((my) => d.byMy.get(my).get(r.id)?.total ?? 0)]
    row.eachCell((c) => c.col > 1 && (c.numFmt = "#,##0"))
    row.getCell(4).numFmt = SIGNED
  })
  ws.getColumn(1).width = 20
  for (let c = 2; c <= 4 + full.length; c++) ws.getColumn(c).width = 16
  const top = rows.slice(0, 12)
  if (!top.length) return null
  const end = 4 + top.length
  return {
    sheet,
    type: "bar",
    title: `U.S. ${m.name} Inspections by Destination (MT)`,
    subtitle: `Week ${m.week}: ${shortMy(m.current)} vs ${shortMy(m.current - 1)}`,
    cats: top.map((r) => d.names[r.id]),
    catRef: ref(sheet, "A5", `A${end}`),
    format: "#,##0",
    axisFormat: "#,##0",
    series: [
      { name: head.getCell(2).value, nameRef: ref(sheet, "B4"), ref: ref(sheet, "B5", `B${end}`), values: top.map((r) => r.last), color: "A6A6A6" },
      { name: head.getCell(3).value, nameRef: ref(sheet, "C4"), ref: ref(sheet, "C5", `C${end}`), values: top.map((r) => r.now), color: "2E75B6" },
    ],
    from: { col: 5 + full.length, row: 3 },
    to: { col: 15 + full.length, row: 28 },
  }
}

export async function buildArchiveWorkbook(m) {
  const { default: ExcelJS } = await import("exceljs")
  const wb = new ExcelJS.Workbook()
  wb.creator = "tyro Trade · tyro Cbot"
  const charts = weeklyTable(wb, m)
  weeklyData(wb, m)
  const psdRow = psdSheet(wb, m)
  soldSheet(wb, m, psdRow)
  const sales = commitmentsSheet(wb, m)
  if (sales) charts.push(sales)
  sixYearSheet(wb, m)
  const dest = destinationSheet(wb, m)
  if (dest) charts.push(dest)
  const buffer = await wb.xlsx.writeBuffer()
  return addCharts(buffer, charts)
}

export async function downloadArchive(product, { loadFile, loadArchive, merge }) {
  const [es, ins, live, archive, countries] = await Promise.all([
    loadFile("export-sales"),
    loadFile("export-inspections").catch(() => null),
    loadFile("wasde").catch(() => null),
    loadArchive().catch(() => null),
    loadFile(`export-sales-countries-${product}`).catch(() => null),
  ])
  const wasde = live && archive ? merge(archive, live) : live
  const m = buildArchiveModel({ es, ins, wasde, product, countries })
  if (!m) return false
  const bytes = await buildArchiveWorkbook(m)
  const url = URL.createObjectURL(new Blob([bytes], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" }))
  const link = document.createElement("a")
  link.href = url
  link.download = `Weekly Export of ${m.name} Archive.xlsx`
  document.body.appendChild(link)
  link.click()
  link.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
  return true
}
