import { graphPostNoContent, STATUS } from "@/lib/graph"
import { MAX_ATTACHMENT_BYTES, MAIL_SEND_SCOPES } from "@/lib/sendFileMail"

/** Graph'ın tek istek sınırı ~4 MB: gövde + gömülü görseller (base64) bunun altında kalmalı. */
const MAX_REQUEST_CHARS = Math.floor(MAX_ATTACHMENT_BYTES * 1.25)

const recipients = (list) =>
  list
    .filter((p) => p.address)
    .map((p) => ({ emailAddress: { address: p.address, name: p.name || undefined } }))

/**
 * Notu kullanıcının KENDİ kutusundan HTML posta olarak gönderir (`/me/sendMail`, `Mail.Send`;
 * Gönderilmiş Öğeler'de durur). `mail`: `noteMail` çıktısı.
 * @returns {Promise<{ok: true} | {ok: false, reason: "no-recipient" | "too-large" | "denied" | "send", detail?: string}>}
 */
export async function sendNoteMail(instance, account, { to, cc = [], subject, mail }) {
  const toList = recipients(to)
  if (!toList.length) return { ok: false, reason: "no-recipient" }
  const size = mail.html.length + mail.attachments.reduce((n, a) => n + a.contentBytes.length, 0)
  if (size > MAX_REQUEST_CHARS) return { ok: false, reason: "too-large" }
  const res = await graphPostNoContent(instance, account, {
    path: "/me/sendMail",
    scopes: MAIL_SEND_SCOPES,
    body: {
      message: {
        subject,
        body: { contentType: "HTML", content: mail.html },
        toRecipients: toList,
        ccRecipients: recipients(cc),
        attachments: mail.attachments,
      },
      saveToSentItems: true,
    },
  })
  if (res.status === STATUS.ready) return { ok: true }
  return {
    ok: false,
    reason: res.status === STATUS.denied ? "denied" : "send",
    detail: res.error ?? String(res.httpStatus ?? ""),
  }
}
