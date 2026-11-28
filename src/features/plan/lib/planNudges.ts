import { isFocusEvent } from "@/lib/focusEvent"
import { addDays, startOfDay } from "@/lib/leaveDays"
import { localDayKey } from "@/lib/todo"
import { dayLoad, ownEvents, type PlanEvent } from "./planDay"

export interface PlanLeave {
  id: string
  start: Date | string
  end: Date | string
  statusKind?: string
}

export type Nudge =
  | { kind: "invite" | "summary"; id: string; event: PlanEvent }
  | { kind: "conflict"; id: string; event: PlanEvent; other: PlanEvent }
  | { kind: "leaveMeetings"; id: string; day: Date; count: number }
  | { kind: "autoReply"; id: string; day: Date }
  | { kind: "leaveForm"; id: string; leave: PlanLeave; start: Date; end: Date }

interface Input {
  events: readonly PlanEvent[]
  days: readonly Date[]
  now: Date
  leaves?: readonly PlanLeave[]
}

const VOID = /cancel|reject|declin|void|iptal|red/i
const toDate = (v: Date | string) =>
  typeof v === "string" ? new Date(`${v.slice(0, 10)}T00:00:00`) : v
const sameDay = (a: Date, b: Date) => localDayKey(a) === localDayKey(b)

/**
 * Planlama'nın hatırlatmaları (saf kurallar, üretim yok). Sıra önem sırasıdır:
 * yanıt bekleyen davet · çakışan toplantılar · izinli günde toplantı · imzalı izin formu ·
 * yaklaşan izin için otomatik yanıt · bugün biten toplantının özeti.
 */
export function planNudges({ events, days, now, leaves = [] }: Input): Nudge[] {
  const out: Nudge[] = []
  const today = startOfDay(now)
  const todayKey = localDayKey(now)
  const meetings = ownEvents(events).filter(
    (e) => !e.isAllDay && e.showAs !== "free" && !isFocusEvent(e),
  )
  const upcoming = meetings.filter((e) => e.end.getTime() > now.getTime())

  // Yanıt bekleyen davet: başkasının daveti, henüz yanıtlamadım.
  for (const e of upcoming.filter((x) => x.myResponse === "notResponded").slice(0, 3))
    out.push({ kind: "invite", id: `invite:${e.id}`, event: e })

  // Çakışan toplantılar: her toplantı bir kez (ilk çakıştığıyla).
  const seen = new Set<string>()
  let conflicts = 0
  for (let i = 0; i < upcoming.length && conflicts < 2; i++) {
    const a = upcoming[i]
    if (seen.has(a.id)) continue
    const b = upcoming.find(
      (x, j) => j > i && !seen.has(x.id) && x.start < a.end && x.end > a.start,
    )
    if (!b) continue
    seen.add(a.id).add(b.id)
    conflicts += 1
    out.push({ kind: "conflict", id: `conflict:${a.id}:${b.id}`, event: a, other: b })
  }

  // İzinli günde toplantı ve yaklaşan izin için otomatik yanıt (üç gün içinde, ilk izinli gün).
  const offDays = days.filter((d) => localDayKey(d) >= todayKey && dayLoad(events, d).off)
  for (const d of offDays) {
    const count = meetings.filter((e) => sameDay(e.start, d)).length
    if (count)
      out.push({ kind: "leaveMeetings", id: `leaveMeetings:${localDayKey(d)}`, day: d, count })
  }

  // İmzalı izin formu: başlamamış, iptal ya da reddedilmemiş izin talepleri (önümüzdeki 30 gün).
  const horizon = addDays(today, 30)
  for (const leave of leaves) {
    if (VOID.test(leave.statusKind ?? "")) continue
    const start = toDate(leave.start)
    const end = toDate(leave.end)
    if (Number.isNaN(start.getTime()) || start < today || start > horizon) continue
    out.push({ kind: "leaveForm", id: `leaveForm:${leave.id}`, leave, start, end })
  }

  const soon = offDays.find((d) => d.getTime() <= addDays(today, 3).getTime())
  if (soon) out.push({ kind: "autoReply", id: `autoReply:${localDayKey(soon)}`, day: soon })

  // Bugün biten toplantı: çevrim içi ya da en az iki katılımcılı; en son biten iki tanesi.
  const ended = meetings
    .filter(
      (e) =>
        e.end.getTime() <= now.getTime() &&
        sameDay(e.end, now) &&
        (e.isOnlineMeeting || (e.attendees?.length ?? 0) >= 2),
    )
    .sort((a, b) => b.end.getTime() - a.end.getTime())
    .slice(0, 2)
  for (const e of ended) out.push({ kind: "summary", id: `summary:${e.id}`, event: e })

  return out
}
