// İmza HTML'i: eski Outlook'ta bozulmayan tablo. Kuruluşlar designs.js, görseller images.js.
import { pal } from "../brand/palettes.js"
import { DRAW, esc, img, SANS, T } from "./designs.js"
import { quick } from "./images.js"
import { closingText, SIGNATURES } from "./list.js"
import { linesOf } from "./rows.js"

export { CLOSINGS, closingText, PARTS, SIGNATURES } from "./list.js"
export { esc, SANS as FONT } from "./designs.js"
export { baked, signatureImages } from "./images.js"
export { linesOf } from "./rows.js"

/** İmza → HTML parçası (tek kök <table>, genişlik ≤ 600). variant: "full" | "reply". Kapanış sözü seçildiyse imzanın üstüne iner; seçilmediyse HTML tasarımın kendisidir */
export function signatureHtml(i, o = {}) {
  const html = body(i, o), say = closingText(i.closing, i.lang)
  if (!say || i.hidden.includes("closing")) return html
  const w = +html.match(/width="(\d+)"/)[1]
  return T(w, `<tr><td data-part="closing" style="padding:0;font-family:${SANS};font-size:14px;line-height:21px;mso-line-height-rule:exactly;color:${pal(i.palette).ink}">${esc(say)}</td></tr><tr><td height="16" style="padding:0;height:16px;font-size:0;line-height:0">&nbsp;</td></tr><tr><td style="padding:0">${html}</td></tr>`)
}
function body(i, { variant = "full", images } = {}) {
  const d = SIGNATURES.find((s) => s.id === i.signature) ?? SIGNATURES[0], full = variant === "full", on = (k) => !i.hidden.includes(k)
  const im = images ?? quick(i, variant), html = DRAW[d.id]({ i, p: pal(i.palette), rows: linesOf(i, { variant }), im, full, on })
  if (!full || d.banner || !im.banner || !i.banner || !on("banner")) return html
  const w = Math.min(600, Math.max(480, +html.match(/width="(\d+)"/)[1])), title = i.lang === "en" ? i.banner.titleEn : i.banner.title
  return T(w, `<tr><td style="padding:0">${html}</td></tr><tr><td height="18" style="padding:0;height:18px;font-size:0;line-height:0">&nbsp;</td></tr><tr><td style="padding:0"><a href="${esc(i.banner.url)}">${img("banner", im.banner, w, w / 4, title)}</a></td></tr>`)
}
/** Düz metin karşılığı (.txt ve pano text/plain) */
export const signatureText = (i, o) => [...(i.closing && !i.hidden.includes("closing") ? [closingText(i.closing, i.lang), ""] : []), i.name, ...linesOf(i, o).map((r) => (["role", "company"].includes(r.part) ? r.text.replace("\u00a0", " ") : `${r.label}: ${r.text}`)), ...(i.banner && o?.variant !== "reply" && !i.hidden.includes("banner") ? ["", `${i.lang === "en" ? i.banner.titleEn : i.banner.title}: ${i.banner.url}`] : [])].join("\r\n")
/** Panoya ve dosyaya giderken düzenleme izlerini temizle */
export const cleanHtml = (html) => html.replace(/ data-part="[^"]*"/g, "")
