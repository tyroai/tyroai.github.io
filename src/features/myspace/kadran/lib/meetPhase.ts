/**
 * Kadrandaki toplantının evresi (dakika cinsinden; uygulamanın `event-detail/meetingState` kuralı):
 * başlamaya 15 dakikadan çok varsa "upcoming" (Hazırlan), 15 dakika kala "soon" ve sürerken "live"
 * (Katıl), bitince "ended" (Teams toplantısında Özet).
 */
export type MeetPhase = "upcoming" | "soon" | "live" | "ended"

// Uygulamanın "yakında" eşiği (`meetingState` › SOON_MS): 15 dk kala Katıl öne çıkar.
export const SOON_MIN = 15

export function meetPhase(x: { start: number; end: number }, now: number): MeetPhase {
  if (now >= x.end) return "ended"
  if (now >= x.start) return "live"
  return x.start - now <= SOON_MIN ? "soon" : "upcoming"
}

/** Toplantının o anki tek eylemi: davet yanıtı ayrı (önce gelir). */
export function meetAction(
  x: { start: number; end: number; online?: boolean },
  now: number,
): "prepare" | "join" | "summary" | null {
  const p = meetPhase(x, now)
  if (p === "upcoming") return "prepare"
  if (p === "ended") return x.online ? "summary" : null
  // Sürerken yüz yüze toplantıda eylem yok (başlamışken "Hazırlan" anlamsız); yakında: Hazırlan.
  if (p === "live") return x.online ? "join" : null
  return x.online ? "join" : "prepare"
}

/**
 * Yanıtlanmamış davet başladıysa (Teams toplantısı) tek eylem Katıl: o anda yanıt vermenin anlamı
 * yok, yapılacak iş toplantıya girmek.
 */
export function inviteJoins(
  x: { start: number; end: number; online?: boolean; invite?: boolean },
  now: number,
): boolean {
  return Boolean(x.invite && x.online && meetPhase(x, now) === "live")
}

export type ItemAct = "answer" | "join" | "prepare" | "summary" | "done" | null

/**
 * Bir işin o anki tek eylemi — HER ZAMAN gerçek saate göre (kadran çevrilse de): davette başlamadan
 * Yanıtla, başladıysa (Teams) Katıl, bittiyse (Teams) Özet, bağlantısız bitmiş davette eylem yok;
 * kabul edilmiş toplantıda evreye göre Hazırlan · Katıl · Özet; açık görevde Tamamla.
 */
export function itemAct(
  x: {
    kind: string
    start: number
    end: number
    online?: boolean
    invite?: boolean
    done?: boolean
  },
  now: number,
): ItemAct {
  if (x.kind === "task") return x.done ? null : "done"
  if (x.kind !== "meet") return null
  if (!x.invite) return meetAction(x, now)
  const p = meetPhase(x, now)
  if (p === "ended") return x.online ? "summary" : null
  if (p === "live") return x.online ? "join" : null
  return "answer"
}
