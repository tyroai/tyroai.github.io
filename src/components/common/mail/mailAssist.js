import { requestOpenChat, setPendingAsk } from "@/lib/chatBus"

export function draftReplyWithAssistant(m, t) {
  setPendingAsk({
    question: t("mail.assistPrompt", {
      from: m.from || t("mail.unknownSender"),
      subject: m.subject || t("mail.noSubject"),
      preview: m.preview || "—",
    }),
    agent: "tyroOffice",
  })
  requestOpenChat({ focusComposer: true })
}
