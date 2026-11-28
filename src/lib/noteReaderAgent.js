import { loadSdk, prewarmToken, sendMessage, startConversation } from "@/lib/copilot"
import { noteMessage, parseNoteReply } from "@/lib/noteReader"

/**
 * Not okuyucu ajan (Copilot Studio "TYRO - Note Reader", `docs/integrations/tyro-note-reader.md`):
 * her not için yeni konuşma ve tek mesaj (fiş okuyucunun yolu, `selfservice/lib/receiptReader`).
 * Konuşmalar ayrı: bir notun okuması ötekine karışmasın. Bağlantı kişinin kendi oturumuyla.
 * Her okuma bir Copilot mesajı (≈2 kredi): yalnız kişinin "TYRO düzenlesin" basışıyla.
 */

/** Ajanın şema adı (Copilot Studio › Ayarlar › Gelişmiş › Meta veriler; sır değil). */
export const NOTE_READER_SCHEMA = import.meta.env.VITE_NOTE_READER_SCHEMA || "demo_tyroNoteReader"
const TIMEOUT_MS = 45_000

/** İlk okuma beklemesin: SDK ve oturum belirteci önceden (sessiz, pencere açmaz). */
export function warmNoteReader() {
  loadSdk().catch(() => {})
  prewarmToken().catch(() => {})
}

const withTimeout = (work, ms) =>
  Promise.race([
    work,
    new Promise((_, reject) => setTimeout(() => reject(new Error("timeout")), ms)),
  ])

/** Not → `{ items, notes }` ya da null (cevap okunamadı); bağlantı hatasında fırlatır. */
export function readNote(note, { today = new Date(), lang = "tr" } = {}) {
  const work = (async () => {
    let client = null
    for await (const chunk of startConversation(NOTE_READER_SCHEMA))
      if (chunk.done) client = chunk.client
    if (!client) throw new Error("no conversation")
    let reply = ""
    for await (const chunk of sendMessage(client, noteMessage(note, today, lang))) {
      if (chunk.transient || !chunk.text) continue
      // Akışta metin her parçada baştan gelir; son mesaj tam cevaptır.
      reply = chunk.text
    }
    return parseNoteReply(reply, note, today)
  })()
  return withTimeout(work, TIMEOUT_MS)
}
