
import { causeNoteLazy } from "@/lib/errorCause"
import { notify } from "@/lib/notify"
import { audienceAllows } from "@/lib/audience"
import { sameCatalogName } from "@/lib/agentName"
import { tyroCall } from "@/lib/tyroService"
import { ensureMsalInitialized, msalInstance } from "@/lib/msal"

export const CHAT_FILE_STAGING = {
  audience: "*",
  agents: ["tyroOffice"],
  timeoutMs: 20000,
}

export function stagingEnabledFor(agent, upn, policy = CHAT_FILE_STAGING) {
  return (
    policy.agents.some((n) => sameCatalogName(n, agent?.name)) &&
    audienceAllows(policy.audience, { upn })
  )
}

export function withFileMarkers(text, staged) {
  if (!staged?.length) return text
  const lines = staged.map((f) => `[Ekli dosya: ${f.name} · dosya_id=${f.id}]`)
  return [text, lines.join("\n")].filter(Boolean).join("\n\n")
}

export function dataUrlToBytes(dataUrl) {
  const bin = atob(
    String(dataUrl || "")
      .split(",")
      .pop(),
  )
  const out = new Uint8Array(bin.length)
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i)
  return out
}

export function asciiFileName(name) {
  const ascii = String(name || "")
    .replace(/ı/g, "i")
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^\x20-\x7E]/g, "_")
  return ascii.trim() || "dosya"
}

const defaultCall = (input) => tyroCall("chat-file", input)

export async function stageAttachments(attachments, deps = {}) {
  const { call = defaultCall } = deps
  if (!attachments?.length) return { staged: [], failed: 0 }
  let firstError = null
  const results = await Promise.all(
    attachments.map(async (a) => {
      try {
        const out = await call({
          name: a.name,
          contentType: a.contentType,
          base64: String(a.contentUrl || "")
            .split(",")
            .pop(),
        })
        return out?.id ? { id: out.id, name: a.name } : null
      } catch (err) {
        firstError ??= err
        return null
      }
    }),
  )
  const staged = results.filter(Boolean)
  const failed = attachments.length - staged.length
  return { staged, failed, ...(failed && firstError && { error: firstError }) }
}

export async function textWithStagedFiles(text, attachments, agent, t) {
  if (!attachments?.length) return text
  await ensureMsalInitialized()
  const account = msalInstance.getActiveAccount() ?? msalInstance.getAllAccounts()[0]
  if (!stagingEnabledFor(agent, account?.username)) return text
  const { staged, failed, error } = await stageAttachments(attachments)
  if (failed) {
    notify.warning(t("chat.attach.stageFailed"), {
      description: error && (await causeNoteLazy(t, "dataverse", error)),
    })
  }
  return withFileMarkers(text, staged)
}
