import { foldActivityStep, foldToolCall } from "@/lib/toolTracePolicy"
import { makeId } from "@/features/chat/lib/makeId"

export interface SuggestedAction {
  type?: string
  title: string
  value?: unknown
}

export type StreamChunk = { done: true } | ContentChunk

export interface ContentChunk {
  done?: false
  text: string
  streamType?: string | null
  final?: boolean
  transient?: boolean
  attachments?: unknown[]
  suggestedActions?: SuggestedAction[]
  tool?: unknown
  document?: unknown
}

export interface Activity {
  received: boolean
  steps: string[]
  startedAt: number
  running?: string | null
}

export type RetryDescriptor =
  { kind: "message"; text?: string } | { kind: "action"; actionData?: unknown }

export interface ChatMessage {
  id: string
  role: "user" | "assistant"
  agent?: string
  content: string
  attachments?: unknown[]
  suggestedActions?: SuggestedAction[]
  time: Date
  start?: unknown
  activity?: Activity
  incomplete?: boolean
  retry?: RetryDescriptor
  card?: unknown
}

export type SetMessages = (update: (messages: ChatMessage[]) => ChatMessage[]) => void

export interface StreamContext {
  agent: string
  isCurrent: () => boolean
  setMessages: SetMessages
  startBadge?: unknown
}

export type StreamResult =
  | { aborted: true }
  | {
      aborted?: undefined
      fullText: string
      fullAttachments: unknown[]
      fullSuggested: SuggestedAction[]
      incomplete: boolean
      replyId: string
    }

export async function streamReply(
  generator: AsyncIterable<StreamChunk>,
  { agent, isCurrent, setMessages, startBadge = null }: StreamContext,
): Promise<StreamResult> {
  const replyId = makeId()
  const startedAt = Date.now()
  setMessages((m) => [
    ...m,
    {
      id: replyId,
      role: "assistant",
      agent,
      content: "",
      attachments: [],
      suggestedActions: [],
      time: new Date(),
      start: startBadge,
      activity: { received: false, steps: [], startedAt },
    },
  ])

  const updateActivity = (fn: (a: Activity) => Activity) =>
    setMessages((m) =>
      m.map((msg) =>
        msg.id === replyId
          ? { ...msg, activity: fn(msg.activity ?? { received: false, steps: [], startedAt }) }
          : msg,
      ),
    )
  let fullText = ""
  let fullAttachments: unknown[] = []
  let fullSuggested: SuggestedAction[] = []
  let sawFinal = false
  let sawTransient = false
  const toolBuffer = new Map<unknown, unknown>()
  const docs: unknown[] = []
  for await (const chunk of generator) {
    if (!isCurrent()) return { aborted: true }
    if (chunk.done) break
    if (chunk.document) docs.push(chunk.document)
    if (chunk.tool) {
      sawTransient = true
      const step = foldToolCall(toolBuffer, chunk.tool)
      if (step?.kind === "running") {
        updateActivity((a) => ({
          ...(a ?? { received: false, steps: [], startedAt }),
          received: true,
          running: step.label,
        }))
      } else if (step?.kind === "done") {
        updateActivity((a) => foldActivityStep({ ...a, running: null }, step.label, startedAt))
      }
      continue
    }
    if (chunk.transient) {
      sawTransient = true
      updateActivity((a) => foldActivityStep(a, chunk.text, startedAt))
      continue
    }
    updateActivity((a) => (a.received ? a : { ...a, received: true }))
    if (chunk.final) sawFinal = true
    fullText = chunk.text
    if (chunk.attachments?.length) fullAttachments = chunk.attachments
    if (chunk.suggestedActions?.length) fullSuggested = chunk.suggestedActions
    setMessages((m) =>
      m.map((msg) =>
        msg.id === replyId
          ? {
              ...msg,
              content: fullText,
              attachments: [...fullAttachments, ...docs],
              suggestedActions: fullSuggested,
            }
          : msg,
      ),
    )
  }
  const hasContent =
    Boolean(fullText) || fullAttachments.length + docs.length > 0 || fullSuggested.length > 0
  const incomplete = (hasContent || sawTransient) && !sawFinal
  if (!hasContent && !incomplete) {
    setMessages((m) => m.filter((msg) => msg.id !== replyId))
  }
  return { fullText, fullAttachments, fullSuggested, incomplete, replyId }
}
