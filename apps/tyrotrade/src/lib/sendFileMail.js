import { graphGetBinary, graphPostNoContent, STATUS } from "@/lib/graph"
import { FILES_SCOPES } from "@/hooks/useDriveItems"


export const MAX_ATTACHMENT_BYTES = 3 * 1024 * 1024

export const MAIL_SEND_SCOPES = ["Mail.Send"]

export function toBase64(buffer) {
  const bytes = new Uint8Array(buffer)
  const CHUNK = 0x8000
  let binary = ""
  for (let i = 0; i < bytes.length; i += CHUNK) {
    binary += String.fromCharCode.apply(null, bytes.subarray(i, i + CHUNK))
  }
  return btoa(binary)
}

function toRecipients(list) {
  return list
    .filter((p) => p.address)
    .map((p) => ({ emailAddress: { address: p.address, name: p.name || undefined } }))
}

export function unresolvedRecipients(list) {
  return list.filter((p) => !p.address).map((p) => p.name)
}

export async function sendFileMail(instance, account, { item, to, cc, subject, body }) {
  const toList = toRecipients(to)
  if (toList.length === 0) return { ok: false, reason: "no-recipient" }
  if (item.size != null && item.size > MAX_ATTACHMENT_BYTES) {
    return { ok: false, reason: "too-large" }
  }

  if (!item.itemId) return { ok: false, reason: "no-file" }
  const contentPath = item.driveId
    ? `/drives/${item.driveId}/items/${item.itemId}/content`
    : `/me/drive/items/${item.itemId}/content`
  const content = await graphGetBinary(instance, account, {
    path: contentPath,
    scopes: FILES_SCOPES,
  })
  if (content.status !== STATUS.ready) {
    return {
      ok: false,
      reason: content.status === STATUS.denied ? "denied" : "download",
      detail: content.error ?? String(content.httpStatus ?? ""),
    }
  }
  if (content.data.byteLength > MAX_ATTACHMENT_BYTES) return { ok: false, reason: "too-large" }

  const res = await graphPostNoContent(instance, account, {
    path: "/me/sendMail",
    scopes: MAIL_SEND_SCOPES,
    body: {
      message: {
        subject,
        body: { contentType: "Text", content: body },
        toRecipients: toList,
        ccRecipients: toRecipients(cc),
        attachments: [
          {
            "@odata.type": "#microsoft.graph.fileAttachment",
            name: item.name,
            contentBytes: toBase64(content.data),
          },
        ],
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
