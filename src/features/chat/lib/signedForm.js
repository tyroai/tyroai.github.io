import { htmlOf, isPrintableHtml } from "@/lib/botFiles"

const SLOT_LABEL = "Personel İmzası"
const SLOT_RE = new RegExp(`<div><b>[^<]*</b><span>${SLOT_LABEL}</span></div>`)

const SIGN_CSS =
  ".tyro-sign{position:relative}" +
  ".tyro-sign img{position:absolute;left:0;bottom:calc(100% + 1mm);" +
  "max-height:12mm;max-width:100%;width:auto;height:auto}"

const pdfCss = (portrait) =>
  "body{background:#fff!important;margin:0!important}" +
  `.sheet{width:${portrait ? 186 : 273}mm!important;margin:0!important;padding:2mm 1mm 0!important;` +
  "border-radius:0!important;box-shadow:none!important}" +
  ".print{display:none!important}"

export function isPortraitForm(html) {
  return /@page\{size:A4 portrait/.test(String(html))
}

const DATA_PNG = /^data:image\/png;base64,[A-Za-z0-9+/=]+$/

function injectCss(html, css) {
  const tag = `<style>${css}</style>`
  return html.includes("</head>") ? html.replace("</head>", () => `${tag}</head>`) : tag + html
}

export function canSignHtml(html) {
  return typeof html === "string" && SLOT_RE.test(html)
}

export function canSignAttachment(att) {
  return isPrintableHtml(att) && canSignHtml(htmlOf(att))
}

export function formatSignedAt(date) {
  return `${date.getDate()}.${String(date.getMonth() + 1).padStart(2, "0")}.${date.getFullYear()}`
}

export function signFormHtml(html, { signatureDataUrl, signedAt }) {
  if (!canSignHtml(html)) throw new Error("no-signature-slot")
  if (!DATA_PNG.test(signatureDataUrl)) throw new Error("bad-signature")
  const when = String(signedAt).replace(/[<>&"]/g, "")
  const slot = `<div class="tyro-sign"><img src="${signatureDataUrl}" alt=""><b>${when}</b><span>${SLOT_LABEL}</span></div>`
  return injectCss(
    html.replace(SLOT_RE, () => slot),
    SIGN_CSS,
  )
}

const SLOT_CSS =
  ".tyro-slot{position:relative}" +
  ".tyro-slot i{position:absolute;left:0;bottom:calc(100% + 1mm);box-sizing:border-box;" +
  "width:48mm;height:12mm;display:flex;align-items:center;justify-content:center;" +
  "border:1.5px dashed #94a3b8;border-radius:2mm;background:#f1f5f9;color:#64748b;" +
  "font:600 9pt system-ui,sans-serif;font-style:normal}"

export function markSignSlot(html, label) {
  if (!canSignHtml(html)) return html
  const text = String(label).replace(/[<>&"]/g, "")
  return injectCss(
    html.replace(SLOT_RE, (m) => m.replace("<div>", `<div class="tyro-slot"><i>${text}</i>`)),
    SLOT_CSS,
  )
}

export function pdfReadyHtml(html) {
  const lang = String(html).match(/<html[^>]*\slang="([^"]+)"/)?.[1] || "tr"
  const upper = html.replace(
    /<h2>([^<]*)<\/h2>/g,
    (_, text) => `<h2>${text.toLocaleUpperCase(lang)}</h2>`,
  )
  return injectCss(upper, `${pdfCss(isPortraitForm(html))}h2{text-transform:none!important}`)
}

const TR_ASCII = {
  ç: "c",
  ğ: "g",
  ı: "i",
  İ: "I",
  ö: "o",
  ş: "s",
  ü: "u",
  Ç: "C",
  Ğ: "G",
  Ö: "O",
  Ş: "S",
  Ü: "U",
}

export function personalFileName(name, person) {
  const who = String(person || "")
    .trim()
    .replace(/[çğıİöşüÇĞÖŞÜ]/g, (c) => TR_ASCII[c])
    .replace(/[^A-Za-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "")
  const s = String(name || "")
  if (!who) return s
  if (/^Izin_Formu_/i.test(s)) return s.replace(/^(Izin_Formu)_[^_]+_/i, (_, k) => `${k}_${who}_`)
  if (/^Masraf_Formu_/i.test(s)) return s.replace(/^(Masraf_Formu)_/i, (_, k) => `${k}_${who}_`)
  return s
}

export function formTitleOf(html) {
  const raw = String(html).match(/<title>([^<]*)<\/title>/)?.[1] ?? ""
  return raw
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#x27;|&#39;/g, "'")
    .trim()
}

export function signedPdfName(name) {
  const base = String(name || "Form").replace(/\.[^.]+$/, "") || "Form"
  return `${base}_imzali.pdf`
}
