const KEY = "tyro-warm-day-v1"

const today = (now: Date) =>
  `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`

export function claimWarmToday(agentId: string, now: Date = new Date()): boolean {
  try {
    const day = today(now)
    const raw = JSON.parse(window.localStorage.getItem(KEY) ?? "null") as {
      day?: string
      agents?: string[]
    } | null
    const agents = raw?.day === day && Array.isArray(raw.agents) ? raw.agents : []
    if (agents.includes(agentId)) return false
    window.localStorage.setItem(KEY, JSON.stringify({ day, agents: [...agents, agentId] }))
    return true
  } catch {
    return false
  }
}
