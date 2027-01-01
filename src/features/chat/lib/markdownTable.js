
function cleanText(value) {
  return (value || "")
    .replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")
    .replace(/[*_`~]/g, "")
    .trim()
}

const EMPTY_CELLS = new Set(["", "—", "-", "–", "n/a", "N/A", "null", "yok"])

export function extractTables(markdown) {
  if (typeof markdown !== "string" || !markdown.includes("|")) return []

  const lines = markdown.split("\n")
  const tables = []
  let i = 0
  let lastProse = ""

  while (i < lines.length) {
    const header = splitRow(lines[i])
    const delimiter = lines[i + 1]
    const isDelimiter =
      header.length >= 2 &&
      typeof delimiter === "string" &&
      /^\s*\|?\s*:?-{2,}:?\s*(\|\s*:?-{2,}:?\s*)*\|?\s*$/.test(delimiter)

    if (!isDelimiter) {
      const trimmed = lines[i].trim()
      if (trimmed && !trimmed.includes("|")) lastProse = trimmed
      i += 1
      continue
    }
    const caption = lastProse
    lastProse = ""

    const rows = []
    let j = i + 2
    while (j < lines.length && lines[j].includes("|")) {
      const cells = splitRow(lines[j])
      if (cells.length === 0) break
      rows.push(Array.from({ length: header.length }, (_, k) => (cells[k] ?? "").trim()))
      j += 1
    }

    if (rows.length > 0) tables.push({ headers: header, rows, caption })
    i = j
  }

  return tables
}

function splitRow(line) {
  if (typeof line !== "string" || !line.includes("|")) return []
  return line
    .trim()
    .replace(/^\|/, "")
    .replace(/\|$/, "")
    .split("|")
    .map((c) => c.trim())
}

export function parseCell(raw) {
  if (typeof raw !== "string") return null
  const text = raw.trim()
  if (EMPTY_CELLS.has(text) || EMPTY_CELLS.has(text.toLowerCase())) return null

  const bare = text.replace(/[*_`]/g, "").trim()

  const isPercent = /%/.test(bare)
  const currency = bare.match(/(USD|EUR|TRY|TL|₺|\$|€)/i)?.[0] ?? null

  const numeric = bare
    .replace(/[%]/g, "")
    .replace(/(USD|EUR|TRY|TL|MT|KG|TON|₺|\$|€)/gi, "")
    .replace(/[\s\u00a0\u202f]/g, "")
    .trim()

  if (!/^[+-]?[\d.,]+$/.test(numeric) || !/\d/.test(numeric)) return null

  const sign = numeric.startsWith("-") ? -1 : 1
  const digits = numeric.replace(/^[+-]/, "")

  const lastDot = digits.lastIndexOf(".")
  const lastComma = digits.lastIndexOf(",")
  let normalised

  if (lastDot >= 0 && lastComma >= 0) {
    const decimalAt = Math.max(lastDot, lastComma)
    const groupChar = decimalAt === lastDot ? "," : "."
    normalised =
      digits.slice(0, decimalAt).split(groupChar).join("") + "." + digits.slice(decimalAt + 1)
  } else if (lastDot >= 0 || lastComma >= 0) {
    const at = Math.max(lastDot, lastComma)
    const sep = digits[at]
    const tail = digits.slice(at + 1)
    const head = digits.slice(0, at)
    const repeats = digits.split(sep).length - 1 > 1
    const isGrouping = repeats || (tail.length === 3 && head.length > 0)
    normalised = isGrouping ? digits.replace(/[.,]/g, "") : head + "." + tail
  } else {
    normalised = digits
  }

  const value = Number(normalised)
  if (!Number.isFinite(value)) return null

  return {
    value: sign * value,
    unit: isPercent ? "%" : currency ? currency.toUpperCase() : "",
  }
}

function columnIsNumeric(rows, index) {
  let filled = 0
  let parsed = 0
  for (const row of rows) {
    const cell = row[index]
    if (!cell || EMPTY_CELLS.has(cell)) continue
    filled += 1
    if (parseCell(cell)) parsed += 1
  }
  return filled > 0 && parsed / filled >= 0.6
}

function stripCommonAffixes(labels) {
  if (labels.length < 2) return { labels, prefix: "", suffix: "" }

  const words = labels.map((l) => l.split(/\s+/))
  const lead = []
  for (let i = 0; ; i += 1) {
    const w = words[0][i]
    if (!w || !words.every((ws) => ws.length > i + 1 && ws[i] === w)) break
    lead.push(w)
  }
  const tail = []
  for (let i = 1; ; i += 1) {
    const w = words[0][words[0].length - i]
    if (!w || !words.every((ws) => ws.length > lead.length + i && ws[ws.length - i] === w)) break
    tail.unshift(w)
  }
  if (lead.length === 0 && tail.length === 0) return { labels, prefix: "", suffix: "" }

  const trimmed = words.map((ws) => ws.slice(lead.length, ws.length - tail.length).join(" "))
  if (trimmed.some((l) => l.trim().length < 3)) {
    return { labels, prefix: "", suffix: "" }
  }
  return { labels: trimmed, prefix: lead.join(" "), suffix: tail.join(" ") }
}
const TIME_LIKE =
  /^(\d{4}([-/.]\d{1,2})?|\d{1,2}[./-]\d{1,2}[./-]\d{2,4}|q[1-4]|[1-9]\d?\.\s*(ay|hafta)|(oca|şub|mar|nis|may|haz|tem|ağu|eyl|eki|kas|ara|jan|feb|apr|jun|jul|aug|sep|oct|nov|dec)[\p{L}\p{N}]*([\s.\-/]\d{2,4})?)$/iu

const ROLE_BUDGET = /bütçe|butce|budget|plan|tahmin|forecast|hedef|target|öngör/i
const ROLE_ACTUAL = /gerçekleşen|gerceklesen|actual|realized|realised|fiili|gerçek\b/i
const ROLE_VARIANCE = /\bfark\b|variance|delta|sapma|difference|Δ/i

function classifyInsight({
  series,
  numericHeaders,
  data,
  totalRow,
  timeAxis,
  allPositive,
  excludedRows,
}) {
  const roles = {
    budget: series.find((s) => ROLE_BUDGET.test(s.name) && !ROLE_VARIANCE.test(s.name)) ?? null,
    actual: series.find((s) => ROLE_ACTUAL.test(s.name) && !ROLE_VARIANCE.test(s.name)) ?? null,
    variance: numericHeaders.find((n) => ROLE_VARIANCE.test(n)) ?? null,
  }

  if (roles.budget && roles.actual && roles.budget.key !== roles.actual.key) {
    return { kind: "compare", roles, share: null, peak: null }
  }

  if (timeAxis && series.length >= 1 && data.length >= 4) {
    const key = series[0].key
    const values = data.map((d) => d[key]).filter((v) => typeof v === "number")
    if (values.length === data.length) {
      const mean = values.reduce((a, b) => a + b, 0) / values.length
      const sd = Math.sqrt(values.reduce((a, b) => a + (b - mean) ** 2, 0) / values.length)
      let peakIndex = 0
      values.forEach((v, i) => {
        if (v > values[peakIndex]) peakIndex = i
      })
      const peakValue = values[peakIndex]
      if (sd > 0 && peakValue - mean > 1.5 * sd) {
        return {
          kind: "peak",
          roles,
          share: null,
          peak: {
            index: peakIndex,
            label: data[peakIndex].label,
            value: peakValue,
            mean,
            series: series[0].name,
            seriesKey: key,
          },
        }
      }
    }
    return { kind: "trend", roles, share: null, peak: null }
  }
  if (timeAxis) return { kind: "trend", roles, share: null, peak: null }

  if (series.length === 1 && allPositive && data.length >= 2) {
    const key = series[0].key
    const fromTable = totalRow?.values?.[key]
    const summed = data.reduce((a, d) => a + (d[key] ?? 0), 0)
    const total =
      typeof fromTable === "number" && fromTable > 0
        ? fromTable
        : excludedRows === 0
          ? summed
          : null
    if (total && total > 0) {
      return {
        kind: "share",
        roles,
        peak: null,
        share: {
          total,
          fromTable: typeof fromTable === "number",
          segments: data.map((d) => ({
            label: d.label,
            value: d[key] ?? 0,
            pct: ((d[key] ?? 0) / total) * 100,
          })),
        },
      }
    }
  }

  return { kind: "plain", roles, share: null, peak: null }
}

export function analyseTable(table) {
  if (!table || table.headers.length < 2 || table.rows.length < 2) return null

  const numericCols = table.headers
    .map((_, i) => i)
    .filter((i) => columnIsNumeric(table.rows, i) && !isIndexColumn(table, i))
  if (numericCols.length === 0) return null

  const labelCol = table.headers.findIndex(
    (_, i) => !numericCols.includes(i) && !isIndexColumn(table, i),
  )
  if (labelCol === -1) return null

  const chosen = dominantUnitGroup(table, numericCols)
  const { unit, cols } = chosen
  const excludedSeries = numericCols.length - cols.length

  const series = cols.map((i, k) => ({
    key: `v${k}`,
    name: cleanText(table.headers[i]) || `#${i + 1}`,
  }))
  const numericColsChosen = cols.length
  const data = []
  let excludedRows = 0
  let totalRow = null

  for (const row of table.rows) {
    const label = cleanText(row[labelCol])
    if (!label || EMPTY_CELLS.has(label)) continue
    if (TOTAL_ROW.test(label)) {
      excludedRows += 1
      if (!totalRow) {
        const values = {}
        cols.forEach((col, k) => {
          const parsed = parseCell(row[col])
          if (parsed) values[`v${k}`] = parsed.value
        })
        totalRow = { label, values }
      }
      continue
    }
    const first = parseCell(row[cols[0]])
    if (!first) continue
    if (first.unit && unit && first.unit !== unit) {
      excludedRows += 1
      continue
    }

    const point = { label }
    cols.forEach((col, k) => {
      point[series[k].key] = parseCell(row[col])?.value ?? null
    })
    data.push(point)
  }

  if (data.length < 2) return null

  const plottable = series.filter((s) => data.filter((d) => Number.isFinite(d[s.key])).length >= 2)
  if (plottable.length === 0) return null

  const anyNonZero = data.some((d) =>
    plottable.some((s) => Number.isFinite(d[s.key]) && d[s.key] !== 0),
  )
  if (!anyNonZero) return null

  const affixes = stripCommonAffixes(data.map((d) => d.label))
  affixes.labels.forEach((label, i) => {
    data[i].label = label
  })

  const timeAxis = data.every((d) => TIME_LIKE.test(d.label))
  const sortable = !timeAxis && numericColsChosen === 1
  if (sortable) {
    data.sort((a, b) => Math.abs(b[plottable[0].key] ?? 0) - Math.abs(a[plottable[0].key] ?? 0))
  }
  const singleSeries = plottable.length === 1
  const allPositive = data.every((d) => (d[plottable[0].key] ?? 0) >= 0)
  const longestLabel = Math.max(...data.map((d) => d.label.length))

  const numericHeaders = numericCols.map((i) => cleanText(table.headers[i]))
  const insight = classifyInsight({
    series: plottable,
    numericHeaders,
    data,
    totalRow,
    timeAxis,
    allPositive,
    excludedRows,
  })

  if (insight.roles?.variance) {
    const varCol = numericCols[numericHeaders.indexOf(insight.roles.variance)]
    if (varCol != null) {
      const byLabel = new Map()
      for (const row of table.rows) {
        const label = cleanText(row[labelCol])
        const parsed = parseCell(row[varCol])
        if (label && parsed) byLabel.set(label, parsed.value)
      }
      data.forEach((point, i) => {
        const raw = cleanText(table.rows[i]?.[labelCol] ?? "")
        const value = byLabel.get(point.label) ?? byLabel.get(raw)
        if (typeof value === "number") point.vDiff = value
      })
      if (totalRow) {
        const totalParsed = table.rows
          .map((row) => ({ label: cleanText(row[labelCol]), row }))
          .find((r) => r.label === totalRow.label)
        const parsed = totalParsed ? parseCell(totalParsed.row[varCol]) : null
        if (parsed) totalRow.values.vDiff = parsed.value
      }
      insight.roles = { ...insight.roles, varianceKey: "vDiff" }
    }
  }

  return {
    caption: table.caption ? cleanText(table.caption).replace(/[:：]\s*$/, "") : "",
    ...insight,
    totalRow,
    timeAxis,
    labelHeader: cleanText(table.headers[labelCol]),
    labelAffix: [affixes.prefix, affixes.suffix].filter(Boolean).join(" … "),
    series: plottable,
    data,
    unit,
    excludedRows,
    excludedSeries,
    defaultType: timeAxis ? "line" : "bar",
    horizontal: !timeAxis && (longestLabel > 12 || data.length > 6),
    canPie:
      singleSeries && allPositive && data.length >= 3 && data.length <= 5 && longestLabel <= 18,
  }
}

const TOTAL_ROW = /^(genel\s+)?(toplam|ara\s*toplam|total|subtotal|sum|grand\s+total)\s*:?$/i

const INDEX_HEADER = /^(#|no|nr|sıra|sira|s\.?\s*no|index|idx)$/i

function isIndexColumn(table, i) {
  if (INDEX_HEADER.test(cleanText(table.headers[i]))) return true
  const values = table.rows.map((r) => parseCell(r[i])?.value).filter((v) => typeof v === "number")
  if (values.length < table.rows.length - 1 || values.length < 3) return false
  return values.every((v, k) => v === k + 1)
}

function headerUnit(rawHeader) {
  const header = cleanText(rawHeader)
  const parenthesised = /\(([^)]{1,6})\)\s*$/.exec(header)
  if (parenthesised) return parenthesised[1].trim().toUpperCase()
  const bare = /\b(USD|EUR|TRY|TL|MT|KG|TON)\b/i.exec(header)
  return bare ? bare[1].toUpperCase() : ""
}

function dominantUnitGroup(table, numericCols) {
  const groups = new Map()
  for (const col of numericCols) {
    let weight = 0
    const seen = new Map()
    for (const row of table.rows) {
      const parsed = parseCell(row[col])
      if (!parsed) continue
      seen.set(parsed.unit, (seen.get(parsed.unit) ?? 0) + 1)
      weight += Math.abs(parsed.value)
    }
    const unit =
      [...seen.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] ||
      "" ||
      headerUnit(table.headers[col])
    const group = groups.get(unit) ?? { unit, cols: [], weight: 0 }
    group.cols.push(col)
    group.weight += weight
    groups.set(unit, group)
  }
  return [...groups.values()].sort((a, b) => b.weight - a.weight)[0]
}

export function allChartable(markdown) {
  const out = []
  for (const table of extractTables(markdown)) {
    const analysis = analyseTable(table)
    if (analysis) out.push(analysis)
  }
  return out
}

export function firstChartable(markdown) {
  for (const table of extractTables(markdown)) {
    const analysis = analyseTable(table)
    if (analysis) return analysis
  }
  return null
}
