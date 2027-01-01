
const NS_C = "http://schemas.openxmlformats.org/drawingml/2006/chart"
const NS_A = "http://schemas.openxmlformats.org/drawingml/2006/main"
const NS_R = "http://schemas.openxmlformats.org/officeDocument/2006/relationships"
const REL = "http://schemas.openxmlformats.org/officeDocument/2006/relationships"
const CT_CHART = "application/vnd.openxmlformats-officedocument.drawingml.chart+xml"
const CT_DRAWING = "application/vnd.openxmlformats-officedocument.drawing+xml"

const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;")

export function ref(sheet, from, to) {
  const abs = (a) => a.replace(/^([A-Z]+)(\d+)$/, "$$$1$$$2")
  return `'${String(sheet).replace(/'/g, "''")}'!${abs(from)}${to ? `:${abs(to)}` : ""}`
}

const run = (text, { sz, b = false, color } = {}) =>
  `<a:r><a:rPr lang="en-US" sz="${sz}" b="${b ? 1 : 0}">${color ? `<a:solidFill><a:srgbClr val="${color}"/></a:solidFill>` : ""}</a:rPr><a:t>${esc(text)}</a:t></a:r>`

const para = (text, opts) => `<a:p><a:pPr><a:defRPr sz="${opts.sz}" b="${opts.b ? 1 : 0}"/></a:pPr>${run(text, opts)}</a:p>`

function richTitle(lines, rot) {
  return `<c:title><c:tx><c:rich><a:bodyPr${rot ? ' rot="-5400000" vert="horz"' : ""}/><a:lstStyle/>${lines.join("")}</c:rich></c:tx><c:overlay val="0"/></c:title>`
}

function numCache(values, format = "General") {
  const pts = values.map((v, i) => (typeof v === "number" ? `<c:pt idx="${i}"><c:v>${v}</c:v></c:pt>` : "")).join("")
  return `<c:numCache><c:formatCode>${format}</c:formatCode><c:ptCount val="${values.length}"/>${pts}</c:numCache>`
}

function strCache(values) {
  const pts = values.map((v, i) => `<c:pt idx="${i}"><c:v>${esc(v)}</c:v></c:pt>`).join("")
  return `<c:strCache><c:ptCount val="${values.length}"/>${pts}</c:strCache>`
}

const fill = (color) => `<a:solidFill><a:srgbClr val="${color}"/></a:solidFill>`
const SHOW_NONE =
  '<c:showLegendKey val="0"/><c:showVal val="0"/><c:showCatName val="0"/><c:showSerName val="0"/><c:showPercent val="0"/><c:showBubbleSize val="0"/>'

function pointLabel({ point, lines }) {
  const body = lines.map((t, i) => para(t, { sz: i ? 1200 : 1400, b: true, color: "595959" })).join("")
  return (
    `<c:dLbls><c:dLbl><c:idx val="${point}"/><c:layout><c:manualLayout><c:x val="-0.09"/><c:y val="-0.14"/></c:manualLayout></c:layout>` +
    `<c:tx><c:rich><a:bodyPr/><a:lstStyle/>${body}</c:rich></c:tx>` +
    `<c:spPr>${fill("FFFFFF")}<a:ln w="9525">${fill("BFBFBF")}</a:ln></c:spPr><c:dLblPos val="t"/>` +
    '<c:showLegendKey val="0"/><c:showVal val="1"/><c:showCatName val="0"/><c:showSerName val="0"/><c:showPercent val="0"/><c:showBubbleSize val="0"/>' +
    `</c:dLbl>${SHOW_NONE}</c:dLbls>`
  )
}

function series(s, i, chart) {
  const tx = `<c:tx><c:strRef><c:f>${esc(s.nameRef)}</c:f>${strCache([s.name])}</c:strRef></c:tx>`
  const cat = chart.type === "bar"
    ? `<c:cat><c:strRef><c:f>${esc(chart.catRef)}</c:f>${strCache(chart.cats)}</c:strRef></c:cat>`
    : `<c:cat><c:numRef><c:f>${esc(chart.catRef)}</c:f>${numCache(chart.cats)}</c:numRef></c:cat>`
  const val = `<c:val><c:numRef><c:f>${esc(s.ref)}</c:f>${numCache(s.values, chart.format ?? "General")}</c:numRef></c:val>`
  const label = chart.label && chart.label.series === i ? pointLabel(chart.label) : ""
  if (chart.type === "bar") {
    return `<c:ser><c:idx val="${i}"/><c:order val="${i}"/>${tx}<c:spPr>${fill(s.color)}</c:spPr><c:invertIfNegative val="0"/>${cat}${val}</c:ser>`
  }
  const w = Math.round((s.width ?? 2.25) * 12700)
  return (
    `<c:ser><c:idx val="${i}"/><c:order val="${i}"/>${tx}` +
    `<c:spPr><a:ln w="${w}" cap="rnd">${fill(s.color)}<a:round/></a:ln></c:spPr><c:marker><c:symbol val="none"/></c:marker>` +
    `${label}${cat}${val}<c:smooth val="0"/></c:ser>`
  )
}

const AXIS_TEXT = '<c:txPr><a:bodyPr/><a:lstStyle/><a:p><a:pPr><a:defRPr sz="1000" b="1"/></a:pPr><a:endParaRPr lang="en-US"/></a:p></c:txPr>'
const NO_LINE = "<c:spPr><a:ln><a:noFill/></a:ln></c:spPr>"
const AXIS_LINE = `<c:spPr><a:ln w="9525">${fill("D9D9D9")}</a:ln></c:spPr>`

export function chartXml(chart) {
  const titleLines = [para(chart.title, { sz: 1600, b: true })]
  if (chart.subtitle) titleLines.push(para(chart.subtitle, { sz: 1100, b: false, color: "595959" }))
  const sers = chart.series.map((s, i) => series(s, i, chart)).join("")
  const bar = chart.type === "bar"
  const plot = bar
    ? `<c:barChart><c:barDir val="bar"/><c:grouping val="clustered"/><c:varyColors val="0"/>${sers}<c:gapWidth val="60"/><c:axId val="5001"/><c:axId val="5002"/></c:barChart>`
    : `<c:lineChart><c:grouping val="standard"/><c:varyColors val="0"/>${sers}<c:marker val="1"/><c:axId val="5001"/><c:axId val="5002"/></c:lineChart>`
  const catTitle = chart.xTitle ? richTitle([para(chart.xTitle, { sz: 1100, b: true })]) : ""
  const valTitle = chart.yTitle ? richTitle([para(chart.yTitle, { sz: 1100, b: true })], !bar) : ""
  const catAx =
    `<c:catAx><c:axId val="5001"/><c:scaling><c:orientation val="${bar ? "maxMin" : "minMax"}"/></c:scaling><c:delete val="0"/>` +
    `<c:axPos val="${bar ? "l" : "b"}"/>${catTitle}<c:numFmt formatCode="General" sourceLinked="1"/><c:majorTickMark val="none"/>` +
    `<c:minorTickMark val="none"/><c:tickLblPos val="nextTo"/>${AXIS_LINE}${AXIS_TEXT}<c:crossAx val="5002"/><c:crosses val="autoZero"/><c:auto val="1"/>` +
    `<c:lblAlgn val="ctr"/><c:lblOffset val="100"/>${bar ? "" : '<c:tickLblSkip val="4"/>'}<c:noMultiLvlLbl val="0"/></c:catAx>`
  const valAx =
    `<c:valAx><c:axId val="5002"/><c:scaling><c:orientation val="minMax"/></c:scaling><c:delete val="0"/>` +
    `<c:axPos val="${bar ? "t" : "l"}"/>${bar ? `<c:majorGridlines><c:spPr><a:ln w="6350">${fill("EDEDED")}</a:ln></c:spPr></c:majorGridlines>` : ""}` +
    `${valTitle}<c:numFmt formatCode="${chart.axisFormat ?? "0"}" sourceLinked="0"/><c:majorTickMark val="none"/><c:minorTickMark val="none"/>` +
    `<c:tickLblPos val="nextTo"/>${NO_LINE}${AXIS_TEXT}<c:crossAx val="5001"/><c:crosses val="${bar ? "max" : "autoZero"}"/>` +
    `<c:crossBetween val="${bar ? "between" : "midCat"}"/></c:valAx>`
  return (
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<c:chartSpace xmlns:c="${NS_C}" xmlns:a="${NS_A}" xmlns:r="${NS_R}">` +
    `<c:roundedCorners val="0"/><c:chart>${richTitle(titleLines)}<c:autoTitleDeleted val="0"/>` +
    `<c:plotArea><c:layout/>${plot}${catAx}${valAx}</c:plotArea>` +
    `<c:legend><c:legendPos val="b"/><c:overlay val="0"/>${AXIS_TEXT}</c:legend><c:plotVisOnly val="1"/><c:dispBlanksAs val="gap"/></c:chart>` +
    `<c:spPr>${fill("FFFFFF")}<a:ln w="9525">${fill("D9D9D9")}</a:ln></c:spPr></c:chartSpace>`
  )
}

function anchor({ from, to }, n, rid) {
  const cell = (tag, p) => `<xdr:${tag}><xdr:col>${p.col}</xdr:col><xdr:colOff>0</xdr:colOff><xdr:row>${p.row}</xdr:row><xdr:rowOff>0</xdr:rowOff></xdr:${tag}>`
  return (
    `<xdr:twoCellAnchor editAs="oneCell">${cell("from", from)}${cell("to", to)}` +
    `<xdr:graphicFrame macro=""><xdr:nvGraphicFramePr><xdr:cNvPr id="${n + 1}" name="Chart ${n}"/><xdr:cNvGraphicFramePr/></xdr:nvGraphicFramePr>` +
    `<xdr:xfrm><a:off x="0" y="0"/><a:ext cx="0" cy="0"/></xdr:xfrm><a:graphic><a:graphicData uri="${NS_C}">` +
    `<c:chart xmlns:c="${NS_C}" xmlns:r="${NS_R}" r:id="${rid}"/></a:graphicData></a:graphic></xdr:graphicFrame><xdr:clientData/></xdr:twoCellAnchor>`
  )
}

const rels = (items) =>
  `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${items
    .map((r) => `<Relationship Id="${r.id}" Type="${REL}/${r.type}" Target="${r.target}"/>`)
    .join("")}</Relationships>`

async function sheetPaths(zip) {
  const book = await zip.file("xl/workbook.xml").async("string")
  const bookRels = await zip.file("xl/_rels/workbook.xml.rels").async("string")
  const target = new Map([...bookRels.matchAll(/<Relationship [^>]*Id="([^"]+)"[^>]*Target="([^"]+)"/g)].map((m) => [m[1], m[2]]))
  const out = new Map()
  for (const m of book.matchAll(/<sheet [^>]*name="([^"]+)"[^>]*r:id="([^"]+)"/g)) {
    const t = target.get(m[2]).replace(/^\/?xl\//, "")
    out.set(m[1].replace(/&amp;/g, "&").replace(/&apos;/g, "'"), `xl/${t}`)
  }
  return out
}

export async function addCharts(buffer, charts) {
  const { default: JSZip } = await import("jszip")
  const zip = await JSZip.loadAsync(buffer)
  const paths = await sheetPaths(zip)
  let types = await zip.file("[Content_Types].xml").async("string")
  const bySheet = new Map()
  for (const c of charts) bySheet.set(c.sheet, [...(bySheet.get(c.sheet) ?? []), c])
  let chartNo = 0
  let drawingNo = Object.keys(zip.files).filter((f) => /^xl\/drawings\/drawing\d+\.xml$/.test(f)).length
  for (const [sheet, list] of bySheet) {
    const path = paths.get(sheet)
    if (!path) continue
    drawingNo += 1
    const anchors = []
    const drawingRels = []
    for (const chart of list) {
      chartNo += 1
      const rid = `rId${drawingRels.length + 1}`
      zip.file(`xl/charts/chart${chartNo}.xml`, chartXml(chart))
      types = types.replace("</Types>", `<Override PartName="/xl/charts/chart${chartNo}.xml" ContentType="${CT_CHART}"/></Types>`)
      drawingRels.push({ id: rid, type: "chart", target: `../charts/chart${chartNo}.xml` })
      anchors.push(anchor(chart, chartNo, rid))
    }
    zip.file(
      `xl/drawings/drawing${drawingNo}.xml`,
      `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<xdr:wsDr xmlns:xdr="http://schemas.openxmlformats.org/drawingml/2006/spreadsheetDrawing" xmlns:a="${NS_A}">${anchors.join("")}</xdr:wsDr>`,
    )
    zip.file(`xl/drawings/_rels/drawing${drawingNo}.xml.rels`, rels(drawingRels))
    types = types.replace("</Types>", `<Override PartName="/xl/drawings/drawing${drawingNo}.xml" ContentType="${CT_DRAWING}"/></Types>`)

    const name = path.split("/").pop()
    const relsPath = `xl/worksheets/_rels/${name}.rels`
    const existing = zip.file(relsPath) ? await zip.file(relsPath).async("string") : rels([])
    const rid = `rIdChart${drawingNo}`
    zip.file(
      relsPath,
      existing.replace("</Relationships>", `<Relationship Id="${rid}" Type="${REL}/drawing" Target="../drawings/drawing${drawingNo}.xml"/></Relationships>`),
    )
    let xml = await zip.file(path).async("string")
    if (!xml.includes(`xmlns:r="${NS_R}"`)) xml = xml.replace("<worksheet ", `<worksheet xmlns:r="${NS_R}" `)
    const before = ["<legacyDrawing", "<legacyDrawingHF", "<picture", "<oleObjects", "<tableParts", "<extLst", "</worksheet>"]
    const at = Math.min(...before.map((t) => xml.indexOf(t)).filter((i) => i >= 0))
    xml = `${xml.slice(0, at)}<drawing r:id="${rid}"/>${xml.slice(at)}`
    zip.file(path, xml)
  }
  zip.file("[Content_Types].xml", types)
  return zip.generateAsync({ type: "uint8array", compression: "DEFLATE" })
}
