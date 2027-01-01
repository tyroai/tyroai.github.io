import { promptKeyForAgent } from "@/data/prompts"
import { currentUserKey } from "@/lib/chatSession"

export const DAILY_BRIEF = {
  enabled: true,

  audience: "*",

  windows: [
    { id: "morning", from: 6, to: 11 },
    { id: "evening", from: 16, to: 24 },
  ],

  maxArms: 2,

  freshMs: 15 * 60_000,

  streamCapMs: 180_000,

  prompts: {
    office: {
      morning: { tr: "Sabah özeti hazırla", en: "Prepare my morning brief" },
      evening: { tr: "Gün sonu özeti hazırla", en: "Prepare my end-of-day brief" },
    },
  },
}

export function resolveBriefWindow(now = new Date()) {
  if (!DAILY_BRIEF.enabled) return null
  const h = now.getHours()
  return DAILY_BRIEF.windows.find((w) => h >= w.from && h < w.to) ?? null
}

export function briefWindowId(now = new Date(), win = resolveBriefWindow(now)) {
  if (!win) return null
  const p = (n) => String(n).padStart(2, "0")
  return `${now.getFullYear()}-${p(now.getMonth() + 1)}-${p(now.getDate())}:${win.id}`
}

export function briefWindowStart(now = new Date(), win = resolveBriefWindow(now)) {
  if (!win) return null
  const d = new Date(now)
  d.setHours(win.from, 0, 0, 0)
  return d.getTime()
}

export function briefWindowName(windowId) {
  return typeof windowId === "string" ? windowId.split(":")[1] : null
}

export function briefPromptFor(agentName, windowId, locale) {
  if (!DAILY_BRIEF.enabled) return null
  const name = briefWindowName(windowId)
  if (!name) return null
  const slot = DAILY_BRIEF.prompts[promptKeyForAgent(agentName)]?.[name]
  if (!slot) return null
  return locale === "tr" ? slot.tr : slot.en
}

const FIRED_KEY = "tyro-daily-brief-v1"

function readStamp(windowId) {
  if (!windowId) return null
  try {
    const raw = localStorage.getItem(FIRED_KEY)
    if (!raw) return { tries: 0, used: false }
    const saved = JSON.parse(raw)
    if (saved?.windowId !== windowId || saved?.userKey !== currentUserKey()) {
      return { tries: 0, used: false }
    }
    return {
      tries: Number.isFinite(saved.tries) ? saved.tries : 1,
      used: saved.used === true,
    }
  } catch {
    return null
  }
}

function writeStamp(windowId, stamp) {
  try {
    localStorage.setItem(
      FIRED_KEY,
      JSON.stringify({ windowId, userKey: currentUserKey(), ...stamp }),
    )
    return true
  } catch {
    return false
  }
}

export function canArmBrief(windowId) {
  const stamp = readStamp(windowId)
  if (!stamp) return false
  return !stamp.used && stamp.tries < DAILY_BRIEF.maxArms
}

export function markBriefArmed(windowId) {
  const stamp = readStamp(windowId)
  if (!stamp) return false
  return writeStamp(windowId, { tries: stamp.tries + 1, used: stamp.used })
}

export function releaseBriefArm(windowId) {
  const stamp = readStamp(windowId)
  if (!stamp) return
  writeStamp(windowId, { tries: Math.max(0, stamp.tries - 1), used: stamp.used })
}

export function markBriefUsed(windowId) {
  const stamp = readStamp(windowId)
  writeStamp(windowId, { tries: Math.max(1, stamp?.tries ?? 1), used: true })
}

export function continueAsk({ unread, briefs, briefAsk, arg }) {
  return unread === 0 && briefs > 0 && briefAsk ? briefAsk : arg
}
