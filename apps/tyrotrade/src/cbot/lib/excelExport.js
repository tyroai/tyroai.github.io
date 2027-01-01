
const MINUS = /[−–]/g

export function parseNumber(text, locale) {
  const raw = String(text ?? "").trim().replace(MINUS, "-").replace(/\s/g, "")
  if (!raw) return null
  const pct = raw.endsWith("%") || raw.startsWith("%")
  const body = raw.replace(/%/g, "")
  const [group, decimal] = locale === "tr" || locale === "ru" ? [".", ","] : [",", "."]
  const g = `\\${group}`
  const d = `\\${decimal}`
  const shape = new RegExp(`^[+-]?(\\d{1,3}(${g}\\d{3})+|\\d+)(${d}\\d+)?$`)
  if (!shape.test(body)) return null
  const value = Number(body.split(group).join("").replace(decimal, "."))
  if (!Number.isFinite(value)) return null
  return pct ? { value: value / 100, percent: true } : { value, percent: false }
}

export function sheetName(name, used) {
  const base = String(name || "Sheet").replace(/[[\]:*?/\\]/g, " ").replace(/\s+/g, " ").trim().slice(0, 31) || "Sheet"
  let out = base
  for (let n = 2; used.has(out.toLowerCase()); n++) out = `${base.slice(0, 31 - String(n).length - 1)} ${n}`
  used.add(out.toLowerCase())
  return out
}

export function sheetRows({ title, subtitle, source, columns, rows }, locale) {
  const cell = (text) => {
    const n = parseNumber(text, locale)
    if (n) return n.percent ? { t: "n", v: n.value, z: "0.0%" } : { t: "n", v: n.value }
    const s = String(text ?? "").trim()
    return s === "—" || s === "" ? null : s
  }
  return [
    ...[title, subtitle, source].filter(Boolean).map((line) => [line]),
    [],
    columns.map((c) => c.label),
    ...rows.map((r) => columns.map((_, i) => cell(r[i]))),
  ]
}

export function deltaDir(text) {
  const s = String(text ?? "").trim()
  if (/^[+▲]/.test(s) && /[1-9]/.test(s)) return "up"
  if (/^[−–\-▼]/.test(s) && /[1-9]/.test(s)) return "down"
  return null
}

export function numberFormat(text, locale, { percent, signed }) {
  const decimal = locale === "tr" || locale === "ru" ? "," : "."
  const body = String(text ?? "").replace(/%/g, "").trim()
  const at = body.lastIndexOf(decimal)
  const places = at >= 0 && /^\d+$/.test(body.slice(at + 1)) ? body.length - at - 1 : 0
  const base = `#,##0${places ? `.${"0".repeat(places)}` : ""}${percent ? "%" : ""}`
  return signed ? `+${base};-${base};${base}` : base
}

const INK = "FF111827"
const MUTED = "FF6B7280"
const TONE = { up: "FF15803D", down: "FFB91C1C" }
const HEAD_FILL = { type: "pattern", pattern: "solid", fgColor: { argb: "FFF3F4F6" } }

function writeSheet(ws, sheet, locale) {
  const meta = [
    [sheet.title, { bold: true, size: 13, color: { argb: INK } }],
    [sheet.subtitle, { size: 10, color: { argb: MUTED } }],
    [sheet.source, { size: 9, color: { argb: MUTED } }],
  ].filter(([text]) => text)
  meta.forEach(([text, font]) => (ws.addRow([text]).getCell(1).font = font))
  ws.addRow([])

  const head = ws.addRow(sheet.columns.map((c) => c.label))
  head.height = 15 * Math.max(...sheet.columns.map((c) => String(c.label).split("\n").length)) + 4
  head.eachCell((cell, n) => {
    cell.font = { bold: true, color: { argb: INK } }
    cell.fill = HEAD_FILL
    cell.alignment = { wrapText: true, vertical: "bottom", horizontal: sheet.columns[n - 1]?.align === "right" ? "right" : "left" }
  })

  for (const [ri, r] of sheet.rows.entries()) {
    const row = ws.addRow([])
    let tall = 1
    sheet.columns.forEach((col, i) => {
      const text = r[i]
      const cell = row.getCell(i + 1)
      const n = parseNumber(text, locale)
      const align = { vertical: "middle", horizontal: col.align === "right" ? "right" : "left" }
      if (n) {
        cell.value = n.value
        cell.numFmt = numberFormat(text, locale, { percent: n.percent, signed: col.delta })
        const dir = col.delta ? deltaDir(text) : null
        if (dir) cell.font = { color: { argb: TONE[dir] } }
        cell.alignment = align
        return
      }
      const s = String(text ?? "").trim()
      if (s === "—" || s === "") return
      const [main, ...rest] = s.split("\n")
      if (rest.length) {
        cell.value = { richText: [{ text: main }, { text: `\n${rest.join(" ")}`, font: { size: 8, color: { argb: MUTED } } }] }
        cell.alignment = { ...align, wrapText: true }
        tall = 2
      } else {
        cell.value = s
        cell.alignment = align
      }
    })
    if (tall > 1) row.height = 28
    if (sheet.strong?.includes(ri)) {
      row.eachCell({ includeEmpty: true }, (cell) => {
        cell.font = { ...cell.font, bold: true }
        cell.fill = HEAD_FILL
      })
    }
  }

  sheet.columns.forEach((_, i) => {
    const longest = [sheet.columns[i]?.label, ...sheet.rows.map((r) => r[i])]
      .flatMap((v) => String(v ?? "").split("\n"))
      .reduce((m, v) => Math.max(m, v.length), 0)
    ws.getColumn(i + 1).width = Math.min(48, Math.max(9, longest + 2))
  })
  ws.views = [{ state: "frozen", ySplit: head.number, xSplit: 1 }]
}

export async function downloadXlsx(filename, sheets, locale) {
  const { default: ExcelJS } = await import("exceljs")
  const book = new ExcelJS.Workbook()
  const used = new Set()
  for (const sheet of sheets) {
    const ws = book.addWorksheet(sheetName(sheet.name ?? sheet.title, used))
    writeSheet(ws, sheet, locale)
  }
  const buffer = await book.xlsx.writeBuffer()
  const url = URL.createObjectURL(new Blob([buffer], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" }))
  const link = document.createElement("a")
  link.href = url
  link.download = filename.endsWith(".xlsx") ? filename : `${filename}.xlsx`
  document.body.appendChild(link)
  link.click()
  link.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
