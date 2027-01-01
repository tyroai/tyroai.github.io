import type {
  ChatMessage,
  RetryDescriptor,
  SetMessages,
  StreamChunk,
  StreamResult,
  SuggestedAction,
} from "@/features/chat/lib/streamReply"
import type { Translate } from "@/lib/translate"
import type { findConsentCard } from "@/features/chat/consentCards"

export type Ref<T> = { current: T }
export type Bump = (update: (n: number) => number) => void

export type CopilotClient = unknown

export type ResolvedAction =
  | { kind: "message"; payload: unknown }
  | { kind: "action"; payload: unknown }
  | { kind: "url"; payload?: string }

export interface ChatPort {
  sendMessage(
    client: CopilotClient,
    text: string,
    attachments?: unknown[],
  ): AsyncIterable<StreamChunk>
  sendAction(client: CopilotClient, actionData: unknown): AsyncIterable<StreamChunk>
  filesToAttachments(files: File[]): Promise<unknown[]>
  resolveSuggestedAction(action: SuggestedAction): ResolvedAction
}

export type ConsentCard = NonNullable<ReturnType<typeof findConsentCard>>

export interface ConsentPrompt {
  name: string
  card: ConsentCard
  gen: number
}

export interface OpenAgent {
  agentId?: string
  name?: string
  description?: string
}

export interface PickedFile {
  name: string
  size: number
  type: string
  file: File
}

export interface TurnRefs {
  abortGenRef: Ref<number>
  copilotClientRef: Ref<{ client: CopilotClient; agentId: string } | null>
  startBadgeRef: Ref<unknown>
  autoConsentRef: Ref<boolean | null>
  conversationReadyRef: Ref<Promise<unknown> | null>
  resumedRef: Ref<boolean>
  recoveringRef: Ref<boolean>
  conversationIdRef: Ref<string | null>
  firstReplyNoticeRef: Ref<boolean>
}

export interface TurnSetters {
  setMessages: SetMessages
  setOrbState: (state: "idle" | "thinking" | "speaking") => void
  setBusy: (busy: boolean) => void
  setConsentPrompt: (prompt: ConsentPrompt | null) => void
  setConsentWait: (wait: boolean) => void
  setConversationTick: Bump
  setResetNonce: Bump
  setIsNearBottom: (near: boolean) => void
  setInput: (text: string) => void
}

export interface TurnNotifier {
  armTurn(text: string | undefined): void
  resolveTurn(result: { answer?: string; failed: boolean }): void
  cancelTurn(): void
}

export interface TurnEffects {
  isOffline(): boolean
  notifyOffline(): void
  showFirstReplyNotice(options: { duration: number }): void
  chatFailureMessage(t: Translate, err: unknown, agent: string): Promise<ChatMessage>
  textWithStagedFiles(
    text: string,
    attachments: unknown[],
    agent: OpenAgent | null | undefined,
    t: Translate,
  ): Promise<string>
  openUrl(url: string): void
}

export interface TurnContext {
  port: ChatPort
  agent: string
  t: Translate
  notifier: TurnNotifier
  refs: TurnRefs
  setters: TurnSetters
  effects: TurnEffects
  consentPrompt: ConsentPrompt | null
  input: string
  schemaName?: string | null
  inDock?: boolean
  resolveOpenAgent(agent: string): OpenAgent | null | undefined
}

export type Completed = Exclude<StreamResult, { aborted: true }>

export interface TurnSpec {
  before?: () => void
  makeGenerator: (client: CopilotClient) => AsyncIterable<StreamChunk>
  armText?: string
  retry: RetryDescriptor
  label: string
  recover?: boolean
}
