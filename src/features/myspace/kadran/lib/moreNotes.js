/**
 * TYRO'nun ek notlarının kuralları (saf, testli; metin yok — metni `panel/useMoreNotes` kurar):
 * çakışan davet, izin öncesi hazırlık, önemli posta, toplantı sonrası takip, pazartesi özeti.
 * Hepsi Anasayfa'nın zaten okuduğu veriden (takvim, posta, izinler); yeni istek yok.
 */
import { itemAct } from "./meetPhase"

const DAY = 86_400_000
const dayStart = (d) => {
  const x = new Date(d)
  x.setHours(0, 0, 0, 0)
  return x
}
const own = (e) => !e.owner && !e.isAllDay && e.myResponse !== "declined"
const isMeeting = (e) => own(e) && ((e.attendees?.length ?? 0) > 0 || Boolean(e.isOnlineMeeting))

/**
 * Yanıtlanabilir davet başka bir toplantıyla aynı saatte (en yakını önce): `{ invite, other }`.
 * Öneri ya da kendisi sayılmaz.
 */
export function clashInvites(model, now) {
  const out = []
  for (const x of model.items) {
    if (!x.invite || itemAct(x, now) !== "answer") continue
    const other = model.items.find(
      (y) => y !== x && y.kind === "meet" && !y.prop && y.start < x.end && y.end > x.start,
    )
    if (other) out.push({ invite: x, other })
  }
  return out.sort((a, b) => a.invite.start - b.invite.start)
}

/** Kişinin kendi izin kaydı mı (iptal, ret, taslak değil). */
const VOID = new Set(["rejected", "cancelled", "draft"])

/**
 * İzin öncesi hazırlık: 1–3 gün içinde başlayan izin (en yakını) — kaç gün kaldı ve izin
 * günlerine düşen toplantı sayısı (otomatik yanıt ve toplantıları devretme zamanı).
 */
export function leavePrep(leaves, events, now) {
  if (!Array.isArray(leaves)) return null
  const today = dayStart(now)
  let best = null
  for (const l of leaves) {
    if (!l?.start || VOID.has(l.statusKind)) continue
    const start = dayStart(l.start)
    const days = Math.round((start - today) / DAY)
    if (days < 1 || days > 3) continue
    if (!best || start < best.start)
      best = { leave: l, start, end: dayStart(l.end ?? l.start), days }
  }
  if (!best) return null
  const until = new Date(best.end.getTime() + DAY)
  const meetings = (events ?? []).filter(
    (e) => isMeeting(e) && e.start >= best.start && e.start < until,
  ).length
  return { ...best, meetings }
}

/**
 * Önemli ve bekleyen posta (Anasayfa'nın okuduğu son iletilerden): okunmamış, son 3 gün içinde
 * gelmiş ama en az 2 saattir bekliyor; yüksek önemli ya da yalnız bana yazılmış ya da yöneticimden.
 * En yenisi önce.
 */
export function importantMail(messages, { me, manager, now }) {
  const mine = String(me ?? "").toLowerCase()
  const boss = String(manager ?? "").toLowerCase()
  return (messages ?? [])
    .filter((m) => {
      if (m.isRead) return false
      const at = new Date(m.receivedDateTime).getTime()
      if (!Number.isFinite(at) || now - at < 2 * 3600_000 || now - at > 3 * DAY) return false
      const from = String(m.from?.emailAddress?.address ?? "").toLowerCase()
      const to = (m.toRecipients ?? []).map((r) =>
        String(r.emailAddress?.address ?? "").toLowerCase(),
      )
      return (
        m.importance === "high" ||
        (boss && from === boss) ||
        (mine && to.length === 1 && to[0] === mine)
      )
    })
    .sort((a, b) => new Date(b.receivedDateTime) - new Date(a.receivedDateTime))
}

/**
 * Toplantı sonrası takip: son 4 saatte biten, kabul edilmiş, en az iki kişilik Teams toplantısı
 * (özetin yapılacakları To Do'ya alınsın). Görülmüşse (`follow:<kimlik>`) çıkmaz. En son biten.
 */
export function followUp(model, now, seen) {
  return (
    model.items
      .filter(
        (x) =>
          x.kind === "meet" &&
          !x.invite &&
          !x.prop &&
          x.online &&
          (x.people ?? 0) >= 2 &&
          x.end <= now &&
          now - x.end <= 240 &&
          !seen.has(`follow:${x.id}`),
      )
      .sort((a, b) => b.end - a.end)[0] ?? null
  )
}

/**
 * Pazartesi sabahı (14:00'e dek) haftanın özeti: toplantı sayısı, saat toplamı ve en yoğun gün.
 * Görülmüşse (`week:<pazartesi>`) çıkmaz; toplantı yoksa null.
 */
export function weekGlance(events, now, seen) {
  const d = new Date(now)
  if (d.getDay() !== 1 || d.getHours() >= 14) return null
  const monday = dayStart(d)
  const key = `week:${monday.getFullYear()}-${monday.getMonth() + 1}-${monday.getDate()}`
  if (seen.has(key)) return null
  const end = new Date(monday.getTime() + 7 * DAY)
  const load = new Map()
  let n = 0
  let minutes = 0
  for (const e of events ?? []) {
    if (!isMeeting(e) || !(e.start >= monday && e.start < end)) continue
    const m = Math.max(0, (e.end - e.start) / 60_000)
    n += 1
    minutes += m
    const k = dayStart(e.start).getTime()
    load.set(k, (load.get(k) ?? 0) + m)
  }
  if (!n) return null
  const busiest = [...load.entries()].sort((a, b) => b[1] - a[1])[0][0]
  return { key, n, hours: Math.round(minutes / 6) / 10, busiest: new Date(busiest) }
}
