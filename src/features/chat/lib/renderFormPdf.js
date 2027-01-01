import { A4_LANDSCAPE, A4_PORTRAIT, jpegToPdf } from "@/features/chat/lib/imagePdf"
import { isPortraitForm, pdfReadyHtml } from "@/features/chat/lib/signedForm"

const FRAME_WIDTH = 1100
const SCALE = 2
const JPEG_QUALITY = 0.9
const NO_SCRIPT_CSP = `<meta http-equiv="Content-Security-Policy" content="script-src 'none'; object-src 'none'; base-uri 'none'">`

function withoutScripts(html) {
  return /<head(\s[^>]*)?>/i.test(html)
    ? html.replace(/<head(\s[^>]*)?>/i, (m) => m + NO_SCRIPT_CSP)
    : NO_SCRIPT_CSP + html
}

function loadFrame(html) {
  return new Promise((resolve, reject) => {
    const frame = document.createElement("iframe")
    frame.setAttribute("aria-hidden", "true")
    frame.tabIndex = -1
    frame.style.cssText = `position:fixed;left:-20000px;top:0;width:${FRAME_WIDTH}px;height:900px;border:0`
    const timer = setTimeout(() => {
      frame.remove()
      reject(new Error("frame-timeout"))
    }, 15_000)
    frame.onload = () => {
      clearTimeout(timer)
      resolve(frame)
    }
    frame.srcdoc = html
    document.body.appendChild(frame)
  })
}

function canvasToJpeg(canvas) {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) =>
        blob
          ? blob.arrayBuffer().then((b) => resolve(new Uint8Array(b)), reject)
          : reject(new Error("jpeg")),
      "image/jpeg",
      JPEG_QUALITY,
    )
  })
}

export async function renderFormPdf(html, { title = "" } = {}) {
  const [{ default: html2canvas }, frame] = await Promise.all([
    import("html2canvas-pro"),
    loadFrame(withoutScripts(pdfReadyHtml(html))),
  ])
  try {
    const doc = frame.contentDocument
    await doc.fonts?.ready
    const sheet = doc.querySelector(".sheet") ?? doc.body
    const canvas = await html2canvas(sheet, {
      scale: SCALE,
      backgroundColor: "#ffffff",
      logging: false,
    })
    const jpeg = await canvasToJpeg(canvas)
    const page = isPortraitForm(html) ? A4_PORTRAIT : A4_LANDSCAPE
    return jpegToPdf(jpeg, { width: canvas.width, height: canvas.height, title, page })
  } finally {
    frame.remove()
  }
}
