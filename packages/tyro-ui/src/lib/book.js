// Excel çalışma kitabı: üstte uygulamanın logosu ve günü, altında donmuş başlık satırı. Kitaplık yalnız kullanılınca iner.
import { PRODUCT_COLOR, PRODUCT_COLORS } from "@tyro/brand/productColors.js"
import { tyroBrandSvg } from "@tyro/brand/brandSvg.js"
import { locale } from "./format.js"
import { floatApp } from "./hooks.js"
import { svgToCanvas } from "./raster.js"

const FONT = "Arial", INK = "FF16141F", SOFT = "FF6F6B7A", LINE = "FFEAE8EF"
const argb = (hex) => `FF${hex.replace("#", "").toUpperCase()}`
/** Rengi beyaza yaklaştır: k = 0 beyaz, 1 rengin kendisi */
const tint = (hex, k) => `#${[1, 3, 5].map((i) => Math.round(255 - (255 - parseInt(hex.slice(i, i + 2), 16)) * k).toString(16).padStart(2, "0")).join("")}`
const ISO = /^\d{4}-\d{2}-\d{2}$/
/** Kitaplık günü UTC'ye göre yazar: yerel gün bir gün geriye düşmesin */
const day = (d) => new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate(), d.getHours(), d.getMinutes()))
const valueOf = (v) => (v === null || v === undefined || v === "" || (typeof v === "number" && !Number.isFinite(v)) ? null : v instanceof Date ? day(v) : typeof v === "string" && ISO.test(v) ? new Date(`${v}T00:00:00Z`) : v)
/** Ekrandaki yazım: yüzde ve lira işareti önde */
const formatOf = (f, tr) => {
  if (!f) return undefined
  const lira = f.match(/^(.*?)\s*"₺"$/); if (lira) return `"₺"${lira[1]};-"₺"${lira[1]}`
  const pct = f.match(/^((?:#,##)?0(?:\.0+)?)%$/); if (pct && tr) return `%${pct[1]};-%${pct[1]}`
  return f
}
/** Hücrenin kabaca kaç harf tuttuğu: sütun, içindekini kesmeyecek kadar geniş */
const lengthOf = (v, f) => (v === null ? 0 : v instanceof Date ? 11 : typeof v === "number" ? Math.round(Math.abs(/%/.test(f ?? "") ? v * 100 : v)).toLocaleString("tr").length + (/\.0/.test(f ?? "") ? 3 : 0) + (/"/.test(f ?? "") ? 2 : 0) + (v < 0 ? 1 : 0) : String(v).length)

/**
 * sheets: [{ name, columns: [{ title, key | get, width, format }], rows }]. İlk sütunu "Toplam" olan son satır kalın yazılır.
 * look: { app, color, logo: { base64, width, height } | null, date: "1 Ocak 2027", tr } (bkz. lookOf)
 */
export function bookOf(Excel, sheets, { app, color, logo, date, tr = true }) {
  const wb = new Excel.Workbook()
  Object.assign(wb, { creator: app, lastModifiedBy: app, company: "TYRO Tech", created: day(new Date()), modified: day(new Date()), title: sheets[0].name })
  const pic = logo ? wb.addImage({ base64: logo.base64, extension: "png" }) : null
  const edge = (c, style = "thin") => ({ style, color: { argb: argb(c) } })
  sheets.forEach((s, n) => {
    const wide = s.columns.length > 6, HEAD = 3
    const ws = wb.addWorksheet(s.name.replace(/[\\/?*[\]:]/g, " ").slice(0, 31), {
      properties: { tabColor: { argb: argb(tint(color, n ? 0.35 : 1)) }, defaultRowHeight: 20 },
      views: [{ state: "frozen", xSplit: s.columns.length > 8 ? 1 : 0, ySplit: HEAD, showGridLines: false }],
      pageSetup: { paperSize: 9, orientation: wide ? "landscape" : "portrait", fitToPage: true, fitToWidth: 1, fitToHeight: 0, printTitlesRow: `${HEAD}:${HEAD}`, margins: { left: 0.4, right: 0.4, top: 0.45, bottom: 0.55, header: 0.2, footer: 0.25 } },
      headerFooter: { oddFooter: `&L&"${FONT},Regular"&8&K6F6B7A${app}&R&"${FONT},Regular"&8&K6F6B7A&P / &N` },
    })
    const formats = s.columns.map((c) => formatOf(c.format, tr)), get = (c, r) => valueOf(c.get ? c.get(r) : r[c.key])
    const all = s.rows.map((r) => s.columns.map((c) => get(c, r))), total = /^(toplam|total)$/i.test(all.at(-1)?.[0] ?? "") ? all.at(-1) : null, table = total ? all.slice(0, -1) : all
    const kindOf = (v) => (v instanceof Date ? "date" : typeof v === "number" ? "num" : "text")
    // Başlık, sütunun çoğunluğuna yaslanır; hücre kendi türüne göre yazılır (tek sütunda tarih de sayı da olabilir)
    const numeric = s.columns.map((_, i) => { let num = 0, rest = 0; for (const r of all) if (r[i] !== null) kindOf(r[i]) === "num" ? num++ : rest++; return num > rest })
    const style = (i, kind, bold) => ({
      font: { name: FONT, size: 10, bold, color: { argb: INK } },
      alignment: { vertical: "middle", horizontal: kind === "num" || (numeric[i] && kind !== "text") ? "right" : "left", indent: 1 },
      border: bold ? { top: edge(color), bottom: edge(color) } : { bottom: edge("#EAE8EF", "hair") },
      numFmt: kind === "date" ? (/[dy]/i.test(formats[i] ?? "") ? formats[i] : "d mmm yyyy") : kind === "num" ? (/[dy]/i.test(formats[i] ?? "") ? "#,##0" : formats[i] ?? "#,##0.##") : "@",
    })
    const KINDS = ["text", "num", "date"], set = (bold) => s.columns.map((_, i) => Object.fromEntries(KINDS.map((k) => [k, style(i, k, bold)]))), body = set(false), foot = set(true)
    s.columns.forEach((c, i) => { ws.getColumn(i + 1).width = Math.min(60, Math.max(c.width ?? 10, String(c.title).length * 1.12 + 4, all.reduce((m, r) => Math.max(m, lengthOf(r[i], formats[i])), 0) * 1.08 + 3)) })
    // Üst bant: solda logo, yanında sayfanın adı ve gün (dar sayfada sağ uçta)
    const band = ws.getRow(1); band.height = 44; ws.getRow(2).height = 6
    let at = 0, sum = 0; while (at < s.columns.length && sum < 27) sum += ws.getColumn(++at).width
    let room = 0; for (let i = at; i < s.columns.length; i++) room += ws.getColumn(i + 1).width
    const beside = room > (s.name.length + date.length) * 1.15 + 6, spot = band.getCell(beside ? at + 1 : s.columns.length)
    spot.value = { richText: [{ text: s.name, font: { name: FONT, size: 11, bold: true, color: { argb: INK } } }, { text: `   ${date}`, font: { name: FONT, size: 10, color: { argb: SOFT } } }] }
    spot.alignment = { vertical: "middle", horizontal: beside ? "left" : "right", indent: 1 }
    if (pic !== null) ws.addImage(pic, { tl: { nativeCol: 0, nativeColOff: 76200, nativeRow: 0, nativeRowOff: 130000 }, ext: { width: logo.width, height: logo.height }, editAs: "oneCell" })
    const head = ws.getRow(HEAD); head.height = 27
    s.columns.forEach((c, i) => { const h = head.getCell(i + 1); h.value = c.title; h.font = { name: FONT, size: 9.5, bold: true, color: { argb: argb(color) } }; h.fill = { type: "pattern", pattern: "solid", fgColor: { argb: argb(tint(color, 0.09)) } }; h.alignment = { vertical: "middle", horizontal: numeric[i] ? "right" : "left", indent: 1 }; h.border = { bottom: edge(tint(color, 0.45)) } })
    const write = (r, k, styles) => { const row = ws.getRow(HEAD + 1 + k); row.height = 20; r.forEach((v, i) => { const x = row.getCell(i + 1); if (v !== null) x.value = v; x.style = styles[i][kindOf(v)] }) }
    table.forEach((r, k) => write(r, k, body)); if (total) write(total, table.length, foot)
    if (table.length > 3) ws.autoFilter = { from: { row: HEAD, column: 1 }, to: { row: HEAD + table.length, column: s.columns.length } }
  })
  return wb
}

/** Sayfadaki uygulamanın adı, ışığı, logosu ve bugünün tarihi */
export async function lookOf() {
  const id = document.documentElement.dataset.tyApp ?? floatApp(), color = PRODUCT_COLORS[id] ?? PRODUCT_COLOR
  const word = tyroBrandSvg({ height: 20, product: id, color }), width = Math.ceil(+word.match(/ width="([\d.]+)"/)[1]) + 4, height = 27
  // Zemin beyaz: yarı saydam tuval Safari'nin gizli penceresinde okunurken lekelenir
  const canvas = await svgToCanvas(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" width="${width}" height="${height}"><rect width="${width}" height="${height}" fill="#fff"/><g transform="translate(2 2)">${word}</g></svg>`, width * 4, height * 4)
  return { app: id ? `tyro ${id}` : "tyro", color, logo: { base64: canvas.toDataURL("image/png"), width, height }, date: new Date().toLocaleDateString(locale(), { day: "numeric", month: "long", year: "numeric" }), tr: locale() === "tr-TR" }
}
