import { useMemo, useState, useSyncExternalStore } from "react"
import { eventsRange, useCalendarEvents } from "@/hooks/useCalendarEvents"
import { useTodoBoard } from "@/hooks/useTodoBoard"
import { worstBoard, worstUpdateTask } from "@/dev/worstCase/calendarEvents"
import { worstPeopleDays } from "@/dev/worstCase/planPeople"
import { useFlaggedLeftovers } from "@/hooks/useFlaggedLeftovers"
import { addDays } from "@/lib/leaveDays"
import { localDayKey } from "@/lib/todo"
import {
  busiestDay,
  dayItems,
  holidayOf,
  dayLoad,
  daySlots,
  nowSlot,
  suggestQueue,
  waitingTasks,
  weekStats,
} from "../lib/planDay"
import { parseSentForms, readSentFormsRaw, subscribeSentForms } from "@/lib/leaveForms"
import { planNudges } from "../lib/planNudges"
import { isWeekend, shownDays, weekendHasContent } from "../lib/planWeekend"
import { leaveRowsOn } from "../lib/planLeave"
import { suggestSlots } from "../lib/planSuggest"

// Bugünün kartı geniş: yarım saatlik dilimler; öteki günler saatlik.
const SLOTS_ON = 19
const SLOTS = 10
const EMPTY = []

const noSent = () => ""

/**
 * Sayfanın verisi: haftanın takvimi (Outlook) ve To Do görevleri, ekranın çizdiği şekle çevrilmiş.
 * `span`: okunan günler (hafta Pzt–Paz, ay tamamı); `days` (dönüşte): ekranda görünenler — hafta
 * içi hep, hafta sonu yalnız kaydı varsa (`lib/planWeekend`).
 * `loading`: seçili haftanın cevabı henüz gelmedi (eldeki olaylar önceki haftanın olabilir).
 * `gone`: geçilen ya da takvime eklenen önerilerin görevleri; `wanted`: "Yer bul" denenler (öne alınır).
 */
export function usePlanData({
  span,
  day,
  scope,
  today,
  now,
  gone,
  wanted,
  moved,
  leaves,
  peopleDays: realPeopleDays = EMPTY,
}) {
  const start = span[0]
  const end = useMemo(() => addDays(span[span.length - 1], 1), [span])
  const cal = useCalendarEvents(start, end)
  // To-Do sayfasıyla aynı pano: bayrağı kalkmış e-posta görevleri düşer.
  const real = useFlaggedLeftovers(useTodoBoard())
  // DEV: `?data=week|worst` deneme panosu (src/dev/worstCase); üretimde ölü kod.
  const [, bump] = useState(0)
  const worst = import.meta.env.DEV ? worstBoard() : null
  const devPeople = import.meta.env.DEV ? worstPeopleDays(today) : null
  const peopleDays = useMemo(
    () => (devPeople ? [...realPeopleDays, ...devPeople] : realPeopleDays),
    [realPeopleDays, devPeople],
  )
  const board = useMemo(
    () =>
      worst
        ? {
            ...real,
            ...worst,
            updateTask: (id, changes) =>
              worstUpdateTask(id, changes).then((ok) => (bump((n) => n + 1), ok)),
          }
        : real,
    [real, worst],
  )
  const fresh = cal.range === eventsRange(start, end)
  const events = fresh ? cal.events : EMPTY
  const todayKey = localDayKey(today)
  const dayKey = localDayKey(day)
  const days = useMemo(
    () =>
      shownDays(span, scope === "month", (d) =>
        weekendHasContent(d, events, board.tasks, peopleDays),
      ),
    [span, scope, events, board.tasks, peopleDays],
  )
  // Öneriler yalnız hafta içine (hafta sonu görünse de oraya iş önerilmez).
  const workDays = useMemo(() => days.filter((d) => !isWeekend(d)), [days])

  const ownLeaves = leaves ?? EMPTY
  const week = useMemo(() => {
    // Gün "izinli": Outlook'ta izin bloğu ya da Self Servis'te onaylı tam gün izin.
    const loads = days.map((d) => {
      const load = dayLoad(events, d)
      const off = load.off || leaveRowsOn(ownLeaves, d).some((r) => !r.clock && !r.pending)
      return off === load.off ? load : { ...load, off }
    })
    return {
      loads,
      busiest: busiestDay(loads),
      cells: days.map((d, i) => {
        const key = localDayKey(d)
        const on = key === dayKey
        const count = on ? SLOTS_ON : SLOTS
        return {
          key,
          date: d,
          on,
          today: key === todayKey,
          past: key < todayKey,
          load: loads[i],
          slots: daySlots(events, d, count),
          count,
        }
      }),
    }
  }, [days, events, dayKey, todayKey, ownLeaves])

  const waiting = useMemo(() => waitingTasks(board.tasks, today), [board.tasks, today])
  const stats = useMemo(
    () => weekStats(events, board.tasks, days, today),
    [events, board.tasks, days, today],
  )
  // Öneri dakikada bir kaymasın: şimdi çeyrek saate yuvarlanır.
  const quarter = Math.floor(now.getTime() / 900_000)
  const suggestions = useMemo(() => {
    // Aday görevler: bugün eklenen, son günü yaklaşan, geciken, tarihsiz (bu sırayla).
    const open = suggestQueue(
      board.tasks,
      today,
      localDayKey(workDays[workDays.length - 1]),
    ).filter((x) => !gone.has(x.id))
    // Saati elle seçilenler olduğu gibi; kalanlar o saatleri dolu sayarak boşluklara yerleşir.
    const fixed = open
      .filter((x) => moved.has(x.id))
      .map((task) => {
        const { start, end } = moved.get(task.id)
        return { id: `${task.id}@${start.getTime()}`, task, start, end }
      })
    const rest = open.filter((x) => !moved.has(x.id))
    const first = wanted.map((id) => rest.find((x) => x.id === id)).filter(Boolean)
    const queue = [...first, ...rest.filter((x) => !first.includes(x))]
    const taken = fixed.map((s) => ({
      id: s.id,
      subject: "",
      start: s.start,
      end: s.end,
      isAllDay: false,
      showAs: "busy",
    }))
    const auto = suggestSlots(queue, [...events, ...taken], workDays, new Date(quarter * 900_000), {
      max: Math.max(0, 3 - fixed.length),
    })
    return [...fixed, ...auto].sort((a, b) => a.start - b.start)
  }, [board.tasks, today, gone, wanted, moved, events, workDays, quarter])

  // İmzalı formu gönderilen izinler (Self Servis'ten ya da Kadran'da "Verdim") sorulmaz.
  const sentRaw = useSyncExternalStore(subscribeSentForms, readSentFormsRaw, noSent)
  // Hatırlatmalar da çeyrek saatte bir yeniden hesaplanır (biten toplantı, yaklaşan izin).
  const nudges = useMemo(() => {
    const sent = parseSentForms(sentRaw)
    const open = (leaves ?? []).filter((l) => !sent.has(String(l.id)))
    return planNudges({ events, days, now: new Date(quarter * 900_000), leaves: open }).filter(
      (n) => !gone.has(n.id),
    )
  }, [events, days, quarter, leaves, gone, sentRaw])

  // Gün gün satırlar; öneriler saat sırasına karışır. Liste seçili günden haftanın sonuna.
  const allSections = useMemo(
    () =>
      days.map((d) => {
        const key = localDayKey(d)
        const holiday = holidayOf(d)
        // Self Servis izni varsa Outlook'taki izin bloğu (aynı iznin yansıması) tekrar yazılmaz.
        const mine = leaveRowsOn(ownLeaves, d)
        const fullLeave = mine.some((r) => !r.clock)
        const items = dayItems(events, board.tasks, d).filter(
          (r) => !(fullLeave && r.kind === "allDay" && r.event.showAs === "oof"),
        )
        const rows = [
          ...(holiday
            ? [
                {
                  kind: "allDay",
                  id: `holiday:${key}`,
                  title: holiday.key,
                  holiday,
                  event: { start: d, end: d, isAllDay: true, showAs: "free" },
                },
              ]
            : []),
          ...mine,
          // Ekip izinleri ve kutlamalar (Takvim'in kayıtları): günün başında, tüm gün.
          ...peopleDays
            .filter((p) => p.firstKey <= key && p.lastKey >= key)
            .filter((p) => p.kind !== "teamLeave" || !isWeekend(d))
            .map((p) => ({ kind: p.kind, id: `${p.id}@${key}`, title: p.title, person: p })),
          ...items,
          ...suggestions
            .filter((s) => localDayKey(s.start) === key)
            .map((s) => ({ kind: "suggest", id: s.id, title: s.task.title, suggestion: s })),
        ]
        return { key, date: d, rows: sortRows(rows) }
      }),
    [days, events, board.tasks, suggestions, peopleDays, ownLeaves],
  )
  // Gün görünümünde yalnız seçili gün; hafta ve ayda seçili günden aralığın sonuna.
  const sections = useMemo(
    () => allSections.filter((s) => (scope === "day" ? s.key === dayKey : s.key >= dayKey)),
    [allSections, dayKey, scope],
  )

  return {
    days,
    status: cal.status,
    loading: cal.status === "loading" || (cal.status === "ready" && !fresh),
    refresh: cal.refresh,
    events,
    board,
    week,
    sections,
    allSections,
    suggestions,
    nudges,
    waiting,
    stats,
    nowAt: dayKey === todayKey ? nowSlot(now, day, SLOTS_ON) : -1,
    isToday: dayKey === todayKey,
    dayKey,
    todayKey,
  }
}

const startOf = (row) =>
  row.kind === "suggest"
    ? row.suggestion.start.getTime()
    : row.kind === "meeting" || row.kind === "focus"
      ? row.event.start.getTime()
      : null

/** Tüm gün başta, saatliler (öneri dahil) saat sırasıyla, görevler sonda. */
function sortRows(rows) {
  // Tüm gün kayıtları başta; kutlama kalabalık ekip izinlerinin arkasında (+n) kaybolmasın.
  const rank = (r) =>
    r.kind === "allDay"
      ? 0
      : r.kind === "myLeave"
        ? 0.1
        : r.kind === "celebration"
          ? 0.3
          : r.kind === "teamLeave"
            ? 0.6
            : r.kind === "task"
              ? 2
              : 1
  return [...rows].sort((a, b) => rank(a) - rank(b) || (startOf(a) ?? 0) - (startOf(b) ?? 0))
}
