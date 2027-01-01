import { errorCause, loadCauseText } from "@/lib/errorCause"
import { makeId } from "@/features/chat/lib/makeId"

const WAIT_MS = 1500

export async function chatFailureMessage(t, err, agent) {
  const code = errorCause("copilot", err)
  let sentence = null
  try {
    const { causeText } = await loadCauseText(WAIT_MS)
    sentence = causeText(t, code)?.sentence ?? null
  } catch {
  }
  const content = [
    t("chat.error", "Yanıt alınamadı. Aynı soruyu tekrar gönderir misin?"),
    sentence,
    `${t("cause.code")} \`${code}\``,
  ]
    .filter(Boolean)
    .join("\n\n")
  return { id: makeId(), role: "assistant", agent, content, attachments: [], time: new Date() }
}
