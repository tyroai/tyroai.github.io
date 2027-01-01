import {
  compressImageFile,
  loadSdk,
  prewarmToken,
  sendMessage,
  startConversation,
} from "@/lib/copilot"
import { ymd } from "@/lib/leaveDays"
import { parseReaderReply } from "./receiptReading"


export const READER_SCHEMA = import.meta.env.VITE_RECEIPT_READER_SCHEMA || "demo_tyroVoucherReader"
const TIMEOUT_MS = 60_000

export function warmReader() {
  loadSdk().catch(() => {})
  prewarmToken().catch(() => {})
}

const dataUrl = (file) =>
  new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onerror = () => reject(reader.error ?? new Error("read failed"))
    reader.onload = () => resolve(reader.result)
    reader.readAsDataURL(file)
  })

const withTimeout = (work, ms) =>
  Promise.race([
    work,
    new Promise((_, reject) => setTimeout(() => reject(new Error("timeout")), ms)),
  ])

export function readReceipt(file, { rotate = 0, today = new Date() } = {}) {
  const work = (async () => {
    const out = await compressImageFile(file, { rotate })
    const [url, client] = await Promise.all([
      dataUrl(out),
      (async () => {
        let got = null
        for await (const chunk of startConversation(READER_SCHEMA))
          if (chunk.done) got = chunk.client
        return got
      })(),
    ])
    if (!client) throw new Error("no conversation")
    const attachment = {
      contentType: out.type || "application/octet-stream",
      name: out.name,
      contentUrl: url,
    }
    let reply = ""
    for await (const chunk of sendMessage(client, `GÖREV: fis-oku\nBUGÜN: ${ymd(today)}`, [
      attachment,
    ])) {
      if (chunk.transient || !chunk.text) continue
      reply = chunk.text
    }
    return parseReaderReply(reply)
  })()
  return withTimeout(work, TIMEOUT_MS)
}
