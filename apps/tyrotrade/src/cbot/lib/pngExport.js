import { CBOT_WORD } from "@/components/brand/tyroCbotLogoPaths"
import { MARK, MARK_BOX, WORD, WORD_BOX, WORD_SHIFT } from "@/components/brand/tyroTradeLogoPaths"
import { inlineStyles, readToken, toSrgb } from "@/lib/chartExport"
import { deltaDir } from "./excelExport"
import { drawWatermark } from "./watermark"


const PAD = 20
const HEADER_H = 54
const FOOTER_H = 30
const FONT = "system-ui, -apple-system, 'Segoe UI', sans-serif"

const [BOX_X, BOX_Y, BOX_W] = MARK_BOX.split(" ").map(Number)

function tokens() {
  return {
    bg: readToken("--card", "#ffffff"),
    ink: readToken("--foreground", "#111111"),
    muted: readToken("--muted-foreground", "#666666"),
    line: readToken("--border", "#dddddd"),
    soft: readToken("--muted", "#f3f4f6"),
    tone: readToken("--logo-tone", "#2f7d5b"),
    deep: readToken("--logo-tone-deep", "#1f5a41"),
    curve: readToken("--logo-curve", "#1e467b"),
    word: readToken("--logo-word", "#1e467b"),
  }
}

function legendColor(item) {
  const scope = document.querySelector(".cbot-page") ?? document.documentElement
  const read = (name) => getComputedStyle(scope).getPropertyValue(name).trim()
  const raw = item.cssVar ? read(item.cssVar) : (item.color ?? "")
  const via = /^var\((--[^),]+)\)$/.exec(raw)
  return toSrgb(via ? read(via[1]) : raw) || "#888888"
}

function drawLogo(ctx, c, x, y, size) {
  ctx.save()
  ctx.translate(x, y)
  ctx.scale(size / BOX_W, size / BOX_W)
  ctx.translate(-BOX_X, -BOX_Y)
  ctx.fillStyle = c.tone
  ctx.fill(new Path2D(MARK.main), "evenodd")
  ctx.fillStyle = c.deep
  ctx.fill(new Path2D(MARK.shade), "evenodd")
  ctx.fillStyle = c.curve
  ctx.fill(new Path2D(MARK.curve), "evenodd")
  ctx.restore()
}

function drawWordmark(ctx, c, x, y) {
  const k = 20 / WORD_BOX.height
  ctx.save()
  ctx.translate(x, y)
  ctx.scale(k, k)
  ctx.translate(-WORD_BOX.left, -WORD_BOX.top)
  ctx.fillStyle = c.word
  ctx.fill(new Path2D(WORD.tyro), "evenodd")
  ctx.translate(0, WORD_SHIFT)
  ctx.fillStyle = c.tone
  ctx.fill(new Path2D(CBOT_WORD.d), "nonzero")
  ctx.restore()
}

function drawFrame(ctx, c, width, height, { title, subtitle, source }) {
  ctx.fillStyle = c.bg
  ctx.fillRect(0, 0, width, height)

  drawLogo(ctx, c, PAD, PAD - 2, 30)
  drawWordmark(ctx, c, PAD + 38, PAD + 3)
  ctx.textBaseline = "alphabetic"

  ctx.textAlign = "right"
  ctx.fillStyle = c.ink
  ctx.font = `600 13px ${FONT}`
  ctx.fillText(title, width - PAD, PAD + 8)
  if (subtitle) {
    ctx.fillStyle = c.muted
    ctx.font = `400 11px ${FONT}`
    ctx.fillText(subtitle, width - PAD, PAD + 24)
  }
  ctx.textAlign = "left"

  ctx.strokeStyle = c.line
  ctx.beginPath()
  ctx.moveTo(PAD, HEADER_H + PAD - 6)
  ctx.lineTo(width - PAD, HEADER_H + PAD - 6)
  ctx.stroke()

  ctx.fillStyle = c.muted
  ctx.font = `400 10px ${FONT}`
  ctx.fillText(source ?? "", PAD, height - PAD + 4)
  ctx.textAlign = "right"
  ctx.fillText(new Date().toISOString().slice(0, 10), width - PAD, height - PAD + 4)
  ctx.textAlign = "left"
}

function makeCanvas(width, height) {
  const scale = 2
  const canvas = document.createElement("canvas")
  canvas.width = width * scale
  canvas.height = height * scale
  const ctx = canvas.getContext("2d")
  ctx.scale(scale, scale)
  return { canvas, ctx }
}

function save(canvas, filename) {
  const link = document.createElement("a")
  link.href = canvas.toDataURL("image/png")
  link.download = filename
  document.body.appendChild(link)
  link.click()
  link.remove()
}

export function cbotFilename(...parts) {
  const safe = parts
    .filter(Boolean)
    .join("-")
    .toLowerCase()
    .replace(/ğ/g, "g").replace(/ü/g, "u").replace(/ş/g, "s")
    .replace(/ı/g, "i").replace(/ö/g, "o").replace(/ç/g, "c")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
  return `tyrocbot-${safe || "gorsel"}-${new Date().toISOString().slice(0, 10)}.png`
}

const LEGEND_ROW_H = 18

function legendRows(legend, measure, maxWidth) {
  const rows = [[]]
  let x = 0
  for (const item of legend) {
    const width = 14 + measure(item.label)
    if (x > 0 && x + width > maxWidth) {
      rows.push([])
      x = 0
    }
    rows.at(-1).push({ item, x })
    x += width + 18
  }
  return rows
}

export async function exportChartPng(svg, { filename, title, subtitle, source, legend = [] }) {
  const rect = svg.getBoundingClientRect()
  const w = Math.max(320, Math.round(rect.width))
  const h = Math.max(200, Math.round(rect.height))
  const probe = makeCanvas(10, 10).ctx
  probe.font = `500 11px ${FONT}`
  const rows = legend.length ? legendRows(legend, (label) => probe.measureText(label).width, w) : []
  const legendH = rows.length ? 12 + rows.length * LEGEND_ROW_H : 0
  const width = w + PAD * 2
  const height = HEADER_H + PAD + h + legendH + FOOTER_H + PAD / 2

  const clone = inlineStyles(svg)
  clone.setAttribute("width", String(w))
  clone.setAttribute("height", String(h))
  clone.setAttribute("xmlns", "http://www.w3.org/2000/svg")
  const url = URL.createObjectURL(
    new Blob([new XMLSerializer().serializeToString(clone)], { type: "image/svg+xml;charset=utf-8" }),
  )
  try {
    const image = await new Promise((resolve, reject) => {
      const img = new Image()
      img.onload = () => resolve(img)
      img.onerror = () => reject(new Error("svg-render-failed"))
      img.src = url
    })
    const c = tokens()
    const { canvas, ctx } = makeCanvas(width, height)
    drawFrame(ctx, c, width, height, { title, subtitle, source })
    drawWatermark(ctx, { x: PAD, y: HEADER_H + PAD, w, h })
    ctx.drawImage(image, PAD, HEADER_H + PAD, w, h)
    ctx.font = `500 11px ${FONT}`
    rows.forEach((row, r) => {
      const y = HEADER_H + PAD + h + 14 + r * LEGEND_ROW_H
      for (const { item, x: dx } of row) {
        ctx.fillStyle = legendColor(item)
        ctx.fillRect(PAD + dx, y - 5, 9, 9)
        ctx.fillStyle = c.ink
        ctx.fillText(item.label, PAD + dx + 14, y + 3)
      }
    })
    save(canvas, filename)
  } finally {
    URL.revokeObjectURL(url)
  }
}

function toneColor(dir) {
  const color = legendColor({ cssVar: dir === "up" ? "--c-up" : "--c-down" })
  if (color !== "#888888") return color
  return dir === "up" ? "#15803d" : "#b91c1c"
}

const LINE_H = 14
const lines = (text) => String(text ?? "").split("\n")

export function exportTablePng({ columns, rows, strong = [], filename, title, subtitle, source }) {
  const c = tokens()
  const probe = makeCanvas(10, 10).ctx
  const measure = (text, font) => {
    probe.font = font
    return Math.max(...lines(text).map((l) => probe.measureText(l).width))
  }
  const widths = columns.map((col, i) => {
    let max = measure(col.label, `600 11px ${FONT}`)
    rows.forEach((r, ri) => (max = Math.max(max, measure(r[i], `${strong.includes(ri) ? 600 : 400} 11px ${FONT}`))))
    return Math.ceil(max) + 20
  })
  const headH = 12 + LINE_H * Math.max(...columns.map((col) => lines(col.label).length))
  const rowH = rows.map((r) => 12 + LINE_H * Math.max(1, ...r.map((v) => lines(v).length)))
  const bodyW = widths.reduce((a, b) => a + b, 0)
  const bodyH = headH + rowH.reduce((a, b) => a + b, 0)
  const width = Math.max(bodyW + PAD * 2, 420)
  const height = HEADER_H + PAD + bodyH + FOOTER_H + PAD / 2
  const { canvas, ctx } = makeCanvas(width, height)
  drawFrame(ctx, c, width, height, { title, subtitle, source })

  const top = HEADER_H + PAD
  ctx.fillStyle = c.soft
  ctx.fillRect(PAD, top, bodyW, headH)
  drawWatermark(ctx, { x: PAD, y: top, w: bodyW, h: bodyH })
  ctx.textBaseline = "middle"
  const tone = { up: toneColor("up"), down: toneColor("down") }
  const cell = (text, colIdx, y, h, head, bold = head) => {
    const x0 = PAD + widths.slice(0, colIdx).reduce((a, b) => a + b, 0)
    const col = columns[colIdx]
    const right = col.align === "right"
    const parts = lines(text)
    const dir = !head && col.delta ? deltaDir(parts[0]) : null
    ctx.textAlign = right ? "right" : "left"
    const x = right ? x0 + widths[colIdx] - 10 : x0 + 10
    const firstY = head ? y + h - 6 - LINE_H * (parts.length - 0.5) : y + h / 2 - (LINE_H * (parts.length - 1)) / 2
    parts.forEach((line, k) => {
      const sub = !head && k > 0
      ctx.font = `${bold ? 600 : 400} ${sub ? 9.5 : 11}px ${FONT}`
      ctx.fillStyle = sub || (head && k > 0) ? c.muted : dir ? tone[dir] : c.ink
      ctx.fillText(line, x, firstY + LINE_H * k)
    })
  }
  columns.forEach((col, i) => cell(col.label, i, top, headH, true))
  let y = top + headH
  rows.forEach((r, ri) => {
    ctx.strokeStyle = c.line
    ctx.beginPath()
    ctx.moveTo(PAD, y)
    ctx.lineTo(PAD + bodyW, y)
    ctx.stroke()
    columns.forEach((_, ci) => cell(r[ci], ci, y, rowH[ri], false, strong.includes(ri)))
    y += rowH[ri]
  })
  save(canvas, filename)
}

