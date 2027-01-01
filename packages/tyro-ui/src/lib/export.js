// Dışa aktarma: gerçek dosya indirir. Ağır kitaplıklar yalnız kullanılınca iner.
export function downloadBlob(blob, name) {
  const a = document.createElement("a")
  a.href = URL.createObjectURL(blob)
  a.download = name
  document.body.append(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(a.href), 4000)
}
export const downloadText = (text, name, type = "text/plain;charset=utf-8") => downloadBlob(new Blob([text], { type }), name)

/** sheets: [{ name, columns: [{ title, key | get, width, format }], rows }] */
export async function downloadXlsx(file, sheets) {
  const X = await import("xlsx")
  const wb = X.utils.book_new()
  for (const s of sheets) {
    const get = (c, r) => (c.get ? c.get(r) : r[c.key])
    const ws = X.utils.aoa_to_sheet([s.columns.map((c) => c.title), ...s.rows.map((r) => s.columns.map((c) => get(c, r) ?? ""))], { cellDates: true })
    ws["!cols"] = s.columns.map((c) => ({ wch: c.width ?? Math.max(10, String(c.title).length + 4) }))
    // Tarih biçimindeki noktalar kaçırılır ("dd.mm.yyyy" SheetJS'te hata verir)
    s.columns.forEach((c, i) => { if (c.format) s.rows.forEach((_, j) => { const cell = ws[X.utils.encode_cell({ r: j + 1, c: i })], day = /[dy]/i.test(c.format); if (cell && (cell.t === "n" || cell.t === "d")) cell.z = day ? c.format.replace(/(^|[^\\])\./g, "$1\\.") : c.format }) })
    ws["!autofilter"] = { ref: X.utils.encode_range({ s: { r: 0, c: 0 }, e: { r: s.rows.length, c: s.columns.length - 1 } }) }
    X.utils.book_append_sheet(wb, ws, s.name.slice(0, 31))
  }
  X.writeFile(wb, file.endsWith(".xlsx") ? file : `${file}.xlsx`)
}
export function downloadCsv(file, columns, rows) {
  const q = (v) => { const s = String(v ?? ""); return /[";\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s }
  const get = (c, r) => (c.get ? c.get(r) : r[c.key])
  downloadText("﻿" + [columns.map((c) => q(c.title)).join(";"), ...rows.map((r) => columns.map((c) => q(get(c, r))).join(";"))].join("\r\n"), file.endsWith(".csv") ? file : `${file}.csv`, "text/csv;charset=utf-8")
}
/** Ekrandaki bir öğeyi PNG'ye çevir */
export async function nodeToPng(el, name, { scale = 2, background = null } = {}) {
  const { default: h2c } = await import("html2canvas-pro")
  const c = await h2c(el, { scale, backgroundColor: background, logging: false, useCORS: true })
  return new Promise((ok) => c.toBlob((b) => { if (name) downloadBlob(b, name); ok(b) }, "image/png"))
}
/** SVG metnini istenen ölçüde PNG'ye çevir: yazı tipi ve adresli görseller içine gömülür */
export async function svgToPng(svg, w, h, name) {
  const { svgToCanvas } = await import("./raster.js")
  const c = await svgToCanvas(svg, w, h)
  return new Promise((ok) => c.toBlob((b) => { if (name) downloadBlob(b, name); ok(b) }, "image/png"))
}
