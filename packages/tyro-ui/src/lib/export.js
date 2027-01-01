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

/** Uygulamanın logosunu ve rengini taşıyan Excel. sheets: [{ name, columns: [{ title, key | get, width, format }], rows }] */
export async function downloadXlsx(file, sheets) {
  const [{ default: Excel }, { bookOf, lookOf }] = await Promise.all([import("exceljs"), import("./book.js")])
  const data = await bookOf(Excel, sheets, await lookOf()).xlsx.writeBuffer()
  downloadBlob(new Blob([data], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" }), file.endsWith(".xlsx") ? file : `${file}.xlsx`)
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
