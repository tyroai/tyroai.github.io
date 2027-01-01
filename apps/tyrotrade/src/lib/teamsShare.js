
export const TEAMS_DEEPLINK_MAX = 2048

const CHAT_BASE = "https://teams.microsoft.com/l/chat/0/0"

export function teamsRecipients(people) {
  return (people || []).map((p) => String(p?.address || "").trim()).filter(Boolean)
}

export function buildTeamsChatLink(addresses, text) {
  const users = (addresses || []).join(",")
  const base = `${CHAT_BASE}?users=${encodeURIComponent(users)}`
  const full = `${base}&message=${encodeURIComponent(text || "")}`
  if (full.length <= TEAMS_DEEPLINK_MAX) return { url: full, truncated: false }
  return { url: base, truncated: true }
}
