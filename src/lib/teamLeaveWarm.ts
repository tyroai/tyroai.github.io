import { readTeamService, type TeamServiceBody } from "@/lib/leaveService"
import { onSessionClear } from "@/lib/sessionCache"

/**
 * Ekibin izinleri, ekip listesi beklenmeden istenir: görevli ekibi zaten kendisi buluyor, liste
 * yalnız cevabı eşlemek için gerekli. Söz bir kez alınır (`takeTeamLeave`); alınmazsa eskir.
 */
type Early = { owner: string; at: number; job: Promise<TeamServiceBody | null> }
const MAX_AGE_MS = 60_000
let early: Early | null = null

const live = (owner: string) =>
  early?.owner === owner && Date.now() - early.at < MAX_AGE_MS ? early : null

export function warmTeamLeave(owner: string): void {
  if (live(owner)) return
  const job = readTeamService()
  // Hata, sözü alan ekranda gösterilir; hiç alınmazsa "yakalanmamış hata" olmasın.
  job.catch(() => {})
  early = { owner, at: Date.now(), job }
}

/** Önceden başlatılmış okuma ya da null; ikinci çağrı yeni istek ister. */
export function takeTeamLeave(owner: string | undefined): Early["job"] | null {
  const hit = owner ? live(owner) : null
  if (hit) early = null
  return hit?.job ?? null
}

onSessionClear(() => {
  early = null
}, "teamLeaveWarm")
