import { loadSdk, prewarmToken, sendMessage, startConversation } from "@/lib/copilot"
import { noteMessage, parseNoteReply } from "@/lib/noteReader"


export const NOTE_READER_SCHEMA = import.meta.env.VITE_NOTE_READER_SCHEMA || "demo_tyroNoteReader"
const TIMEOUT_MS = 45_000

export function warmNoteReader() {
  loadSdk().catch(() => {})
  prewarmToken().catch(() => {})
}

const withTimeout = (work, ms) =>
  Promise.race([
    work,
    new Promise((_, reject) => setTimeout(() => reject(new Error("timeout")), ms)),
  ])

export function readNote(note, { today = new Date(), lang = "tr" } = {}) {
  const work = (async () => {
    let client = null
    for await (const chunk of startConversation(NOTE_READER_SCHEMA))
      if (chunk.done) client = chunk.client
    if (!client) throw new Error("no conversation")
    let reply = ""
    for await (const chunk of sendMessage(client, noteMessage(note, today, lang))) {
      if (chunk.transient || !chunk.text) continue
      reply = chunk.text
    }
    return parseNoteReply(reply, note, today)
  })()
  return withTimeout(work, TIMEOUT_MS)
}
