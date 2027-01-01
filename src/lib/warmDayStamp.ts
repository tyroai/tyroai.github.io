/**
 * Düz ısıtmanın (gün özeti olmayan) günlük damgası. Sohbeti hiç açmayan kişide kayıtlı oturum
 * olmadığından her sayfa açılışı, her sekme ve PWA dönüşü Copilot Studio'ya faturalı bir ısıtma turu
 * harcıyordu. Damga cihazda, asistan başına, yalnız bugünün tarihi (kişisel veri yok). İşaret işten
 * ÖNCE yazılır; yazılamıyorsa ısıtma yapılmaz (`silentSso.js`in dersi: kaybolan işaret = her sekmede
 * bir tur).
 */
const KEY = "tyro-warm-day-v1"

const today = (now: Date) =>
  `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`

/** Bu asistan bugün ısıtılmadıysa damgayı vurur ve `true` döner; ısıtıldıysa ya da depo kapalıysa `false`. */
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
