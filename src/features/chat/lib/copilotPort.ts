import {
  startConversation,
  resumeConversation,
  sendMessage,
  sendAction,
  resolveSuggestedAction,
  filesToAttachments,
  readConversationId,
} from "@/lib/copilot"
import {
  awaitWarmConversation,
  markConversationLive,
  markConversationCold,
  peekWarmBrief,
  subscribeWarm,
} from "@/lib/warmStart"
import { loadChatSession } from "@/lib/chatSession"
import { DAILY_BRIEF, markBriefUsed } from "@/lib/dailyBriefPolicy"

export const copilotPort = {
  startConversation,
  resumeConversation,
  sendMessage,
  sendAction,
  resolveSuggestedAction,
  filesToAttachments,
  readConversationId,
  awaitWarmConversation,
  markConversationLive,
  markConversationCold,
  peekWarmBrief,
  subscribeWarm,
  loadChatSession,
  markBriefUsed,
  dailyBrief: DAILY_BRIEF,
}

export type CopilotPort = typeof copilotPort
