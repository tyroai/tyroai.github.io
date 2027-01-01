import { requestOpenChat, setPendingAsk } from "@/lib/chatBus"

export function askAboutPost(post, t) {
  setPendingAsk({
    question: t(post.tag ? "feed.askPrompt" : "feed.askPromptMail", {
      author: post.author,
      subject: post.subject || t("feed.noSubject"),
      preview: post.preview || "—",
    }),
    agent: "tyroOffice",
  })
  requestOpenChat({ focusComposer: true })
}
