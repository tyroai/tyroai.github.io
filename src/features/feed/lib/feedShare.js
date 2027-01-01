import { teamsChat } from "@/lib/celebrate"
import { graphPostNoContent, STATUS } from "@/lib/graph"
import { MAIL_SEND_SCOPES, toRecipients } from "@/lib/mailSend"


const PREVIEW_MAX = 140

export function shortPreview(text, max = PREVIEW_MAX) {
  const flat = String(text ?? "")
    .replace(/\s+/g, " ")
    .trim()
  if (flat.length <= max) return flat
  const cut = flat.slice(0, max)
  const space = cut.lastIndexOf(" ")
  return `${(space > max * 0.6 ? cut.slice(0, space) : cut).trimEnd()}…`
}

export function shareText(post, t) {
  const subject = post.subject || t("feed.noSubject")
  const preview = shortPreview(post.preview)
  return preview ? `${subject} — ${preview}` : subject
}

export function teamsShareUrl(people, text) {
  return teamsChat(people.map((p) => p.address).filter(Boolean), text)
}

export async function forwardPost(instance, account, { id, to, comment }) {
  const toList = toRecipients(to)
  if (!toList.length) return { ok: false, reason: "no-recipient" }
  const res = await graphPostNoContent(instance, account, {
    path: `/me/messages/${encodeURIComponent(id)}/forward`,
    scopes: MAIL_SEND_SCOPES,
    body: { comment: comment ?? "", toRecipients: toList },
  })
  if (res.status === STATUS.ready) return { ok: true }
  return {
    ok: false,
    reason: res.status === STATUS.denied ? "denied" : "send",
    detail: res.error ?? (res.httpStatus ? String(res.httpStatus) : ""),
    cause: res.detail,
  }
}
