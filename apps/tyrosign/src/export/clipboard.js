// İmzayı panoya ve dosyaya taşır. Panoya "copy" olayıyla yazılır: tarayıcı temizlemez, Outlook'un koşullu yorumları yaşar.
import { downloadText, slug } from "@tyro/ui"
import { cleanHtml, signatureHtml, signatureImages, signatureText } from "../signatures/index.js"

const MSO = `<!--[if mso]><style type="text/css">table{border-collapse:collapse;mso-table-lspace:0pt;mso-table-rspace:0pt}td{mso-line-height-rule:exactly}a{text-decoration:none}</style><![endif]-->`
/** Gövde + Outlook ayarı. whole: başlıklı, tek başına açılan dosya */
export const wrap = (body, { lang = "tr", title = "İmza", whole = false } = {}) => whole
  ? `<!DOCTYPE html>\r\n<html lang="${lang === "en" ? "en" : "tr"}" xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word">\r\n<head>\r\n<meta http-equiv="Content-Type" content="text/html; charset=utf-8">\r\n<meta name="format-detection" content="telephone=no">\r\n<title>${title}</title>\r\n${MSO}\r\n</head>\r\n<body>\r\n${body}\r\n</body>\r\n</html>`
  : `<meta charset="utf-8">${MSO}${body}`

/** Gönderilecek hâl: gerçek PNG/JPEG gömülü, düzenleme izi yok → { html, text } */
export async function readySignature(me, variant = "full") {
  const images = await signatureImages(me, { variant })
  return { html: cleanHtml(signatureHtml(me, { variant, images })), text: signatureText(me, { variant }) }
}
/** Panoya yaz (text/html + text/plain) → "rich" | "plain" | null. Hazır metinle, dokunuşun içinde çağır */
export async function copySignature({ html, text }, lang) {
  const rich = wrap(html, { lang })
  let ok = false
  const put = (e) => { e.preventDefault(); e.stopImmediatePropagation(); e.clipboardData.setData("text/html", rich); e.clipboardData.setData("text/plain", text); ok = true }
  document.addEventListener("copy", put, true)
  try { document.execCommand("copy") } catch { /* aşağıdaki yola düş */ }
  document.removeEventListener("copy", put, true)
  if (ok) return "rich"
  try { await navigator.clipboard.write([new ClipboardItem({ "text/html": new Blob([rich], { type: "text/html" }), "text/plain": new Blob([text], { type: "text/plain" }) })]); return "rich" } catch { /* izin yok */ }
  try { await navigator.clipboard.writeText(text); return "plain" } catch { return null }
}
const fileName = (me, variant) => `imza-${slug(me.name)}${variant === "reply" ? "-yanit" : ""}`
/** Klasik Outlook'un imza klasörüne konacak .htm */
export const downloadHtm = (me, variant, { html }) => downloadText(wrap(html, { lang: me.lang, title: me.name, whole: true }), `${fileName(me, variant)}.htm`, "text/html;charset=utf-8")
export const downloadTxt = (me, variant) => downloadText(`\ufeff${signatureText(me, { variant })}\r\n`, `${fileName(me, variant)}.txt`)
