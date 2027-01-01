import { graphPostNoContent, STATUS } from "@/lib/graph"

export const ETHICS_LINE = {
  enabled: false,
  to: "compliance@tyrotech.example",
  subjectPrefix: "Etik Bildirimi",
  maxChars: 4000,
  keepCopy: false,
}

export const ETHICS_MAIL_SCOPES = ["Mail.Send"]

export function ethicsSubject(reporter) {
  const name = String(reporter ?? "").trim()
  return name ? `${ETHICS_LINE.subjectPrefix} - ${name}` : ETHICS_LINE.subjectPrefix
}

export async function sendEthicsReport(instance, account, { reporter, message }) {
  const text = String(message ?? "").trim()
  if (!text) return { ok: false, reason: "empty" }

  const res = await graphPostNoContent(instance, account, {
    path: "/me/sendMail",
    scopes: ETHICS_MAIL_SCOPES,
    body: {
      message: {
        subject: ethicsSubject(reporter),
        body: { contentType: "Text", content: text },
        toRecipients: [{ emailAddress: { address: ETHICS_LINE.to } }],
      },
      saveToSentItems: ETHICS_LINE.keepCopy,
    },
  })

  if (res.status === STATUS.ready) return { ok: true }
  return {
    ok: false,
    reason:
      res.status === STATUS.denied
        ? "denied"
        : res.status === STATUS.unauthenticated
          ? "unauthenticated"
          : "send",
    detail: res.error ?? String(res.httpStatus ?? ""),
    cause: res.detail,
  }
}
