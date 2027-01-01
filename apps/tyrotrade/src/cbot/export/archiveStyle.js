export const INK = "FF1F2937"
export const MUTED = "FF6B7280"
export const BLUE_BAND = { type: "pattern", pattern: "solid", fgColor: { argb: "FF8EB4E3" } }
export const BLUE_HEAD = { type: "pattern", pattern: "solid", fgColor: { argb: "FFDCE6F1" } }
const THIN = { style: "thin", color: { argb: "FFBFBFBF" } }
export const BOX = { top: THIN, left: THIN, bottom: THIN, right: THIN }
export const SIGNED = "[Color10]+#,##0;[Red]-#,##0;0"

export function col(n) {
  let s = ""
  for (let x = n; x > 0; x = Math.floor((x - 1) / 26)) s = String.fromCharCode(65 + ((x - 1) % 26)) + s
  return s
}
