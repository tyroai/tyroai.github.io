let sdkPromise = null
export function loadSdk() {
  sdkPromise ??= import("@microsoft/agents-copilotstudio-client").catch((err) => {
    sdkPromise = null
    throw err
  })
  return sdkPromise
}
import { msalInstance, copilotStudioRequest } from "./msal"
import { isInteractionRequired, isSessionAlive, clearLocalSession } from "./sessionExpiry"
import { TOOL_TRACE, toolEventOf } from "./toolTracePolicy"
import { toolDocumentOf } from "./botFiles"
import { normalizeAngle, rotatedSize } from "./imageRotate"

const ENVIRONMENT_ID =
  import.meta.env.VITE_COPILOT_ENVIRONMENT_ID || "Default-25885179-367d-4764-87d3-468af9d700f1"

async function getToken() {
  const account = msalInstance.getActiveAccount()
  if (!account) throw new Error("No active account")
  try {
    const result = await msalInstance.acquireTokenSilent({ ...copilotStudioRequest, account })
    return result.accessToken
  } catch (err) {
    if (!isInteractionRequired(err)) throw err
    if (!(await isSessionAlive(msalInstance))) {
      await clearLocalSession(msalInstance)
      window.location.replace(`${import.meta.env.BASE_URL}login`)
      throw new Error("Session expired — signing in again", { cause: err })
    }
    const result = await msalInstance.acquireTokenPopup({ ...copilotStudioRequest, account })
    return result.accessToken
  }
}

export async function prewarmToken() {
  const account = msalInstance.getActiveAccount()
  if (!account) return false
  try {
    await msalInstance.acquireTokenSilent({ ...copilotStudioRequest, account })
    return true
  } catch {
    return false
  }
}

export async function createCopilotClient(schemaName) {
  const { ConnectionSettings } = await loadSdk()
  const settings = new ConnectionSettings({
    environmentId: ENVIRONMENT_ID,
    schemaName,
  })
  return { settings }
}

function streamTypeOf(activity) {
  const ent = activity?.entities?.find((e) => e?.type === "streaminfo")
  return ent?.streamType ?? activity?.channelData?.streamType ?? null
}

function activityToChunk(activity) {
  const tool = TOOL_TRACE.enabled ? toolEventOf(activity) : null
  const toolDoc = toolDocumentOf(activity)
  if (tool || toolDoc) {
    return {
      text: "",
      attachments: [],
      suggestedActions: [],
      transient: true,
      streamType: null,
      final: false,
      done: false,
      tool,
      document: toolDoc,
    }
  }

  const suggested = activity?.suggestedActions?.actions || []
  const hasContent = activity?.text || activity?.attachments?.length || suggested.length
  if (!hasContent) return null
  if (import.meta.env?.DEV) {
    const files = (activity?.attachments || []).filter(
      (a) => a?.contentType !== "application/vnd.microsoft.card.adaptive",
    )
    if (files.length) console.debug("[copilot] non-card attachments:", files)
  }
  const streamType = streamTypeOf(activity)
  const transient =
    streamType === "informative" || (activity?.type === "typing" && streamType !== "streaming")
  return {
    text: activity.text || "",
    attachments: activity.attachments || [],
    suggestedActions: suggested,
    transient,
    streamType,
    final: activity?.type === "message" && !transient,
    done: false,
  }
}

export function readConversationId(client, activity) {
  const fromActivity = activity?.conversation?.id
  if (fromActivity?.trim()) return fromActivity
  const internal = client?.conversationId
  return internal?.trim() ? internal : null
}

export async function* startConversation(schemaName) {
  const [token, { settings }, { CopilotStudioClient }] = await Promise.all([
    getToken(),
    createCopilotClient(schemaName),
    loadSdk(),
  ])
  const client = new CopilotStudioClient(settings, token)

  for await (const activity of client.startConversationStreaming()) {
    const chunk = activityToChunk(activity)
    if (chunk) yield await richChunk(chunk)
  }
  yield {
    text: "",
    attachments: [],
    suggestedActions: [],
    done: true,
    client,
    conversationId: readConversationId(client),
  }
}

export async function resumeConversation(schemaName, conversationId) {
  const [token, { settings }, { CopilotStudioClient }] = await Promise.all([
    getToken(),
    createCopilotClient(schemaName),
    loadSdk(),
  ])
  const client = new CopilotStudioClient(settings, token)
  client.conversationId = conversationId
  return client
}

export const MAX_ATTACHMENT_BYTES = 6 * 1024 * 1024

export const MAX_IMAGE_BYTES = 25 * 1024 * 1024

export function isCompressibleImage(file) {
  return /^image\/(jpe?g|png|webp|bmp)$/i.test(file?.type || "")
}

const IMAGE_TARGET_BYTES = 900 * 1024
const IMAGE_MAX_DIM = 1600

export async function compressImageFile(file, { rotate = 0 } = {}) {
  if (!isCompressibleImage(file)) return file
  let bitmap
  try {
    bitmap = await createImageBitmap(file, { imageOrientation: "from-image" })
  } catch {
    return file
  }
  const turn = normalizeAngle(rotate)
  const scale = Math.min(1, IMAGE_MAX_DIM / Math.max(bitmap.width, bitmap.height))
  const w = Math.max(1, Math.round(bitmap.width * scale))
  const h = Math.max(1, Math.round(bitmap.height * scale))
  const out = rotatedSize(w, h, turn)
  const canvas = document.createElement("canvas")
  canvas.width = out.width
  canvas.height = out.height
  const ctx = canvas.getContext("2d")
  if (turn) {
    ctx.translate(out.width / 2, out.height / 2)
    ctx.rotate((turn * Math.PI) / 180)
    ctx.drawImage(bitmap, -w / 2, -h / 2, w, h)
  } else ctx.drawImage(bitmap, 0, 0, w, h)
  bitmap.close?.()

  const toBlob = (type, q) => new Promise((res) => canvas.toBlob(res, type, q))
  let blob = null
  if (/png/i.test(file.type)) {
    blob = await toBlob("image/png")
    if (blob && blob.size > IMAGE_TARGET_BYTES) blob = null
  }
  if (!blob) {
    for (const q of [0.82, 0.7, 0.6, 0.5]) {
      blob = await toBlob("image/jpeg", q)
      if (blob && blob.size <= IMAGE_TARGET_BYTES) break
    }
  }
  if (!blob || (!turn && blob.size >= file.size)) return file

  const ext = blob.type === "image/png" ? "png" : "jpg"
  const baseName = file.name.replace(/\.[^.]+$/, "")
  return new File([blob], `${baseName}.${ext}`, {
    type: blob.type,
    lastModified: file.lastModified,
  })
}

async function fileToAttachment(file) {
  const out = await compressImageFile(file)
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onerror = () => reject(reader.error ?? new Error("read failed"))
    reader.onload = () =>
      resolve({
        contentType: out.type || "application/octet-stream",
        name: out.name,
        contentUrl: reader.result,
      })
    reader.readAsDataURL(out)
  })
}

export function filesToAttachments(files) {
  return Promise.all((files || []).map(fileToAttachment))
}

async function richChunk(chunk) {
  if (!chunk.document) return chunk
  try {
    const { enrichToolDocument } = await import("@/lib/leaveFormEnrich")
    return { ...chunk, document: await enrichToolDocument(chunk.document) }
  } catch {
    return chunk
  }
}

export async function* sendMessage(client, text, attachments = []) {
  const activity = { type: "message", text }
  if (attachments.length) activity.attachments = attachments
  for await (const reply of client.sendActivityStreaming(activity)) {
    const chunk = activityToChunk(reply)
    if (chunk) yield await richChunk(chunk)
  }
  yield { text: "", attachments: [], suggestedActions: [], done: true }
}

export async function* sendAction(client, actionData) {
  const activity = { type: "message", value: actionData }
  for await (const reply of client.sendActivityStreaming(activity)) {
    const chunk = activityToChunk(reply)
    if (chunk) yield await richChunk(chunk)
  }
  yield { text: "", attachments: [], suggestedActions: [], done: true }
}

export function resolveSuggestedAction(action) {
  if (action.type === "imBack" || action.type === "messageBack") {
    return { kind: "message", payload: action.value ?? action.title }
  }
  if (action.type === "postBack") {
    return { kind: "action", payload: action.value ?? action.title }
  }
  if (action.type === "openUrl") {
    return { kind: "url", payload: action.value }
  }
  return { kind: "message", payload: action.title }
}
