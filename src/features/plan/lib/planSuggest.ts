import { freeWindows } from "@/lib/focusWindow"
import { localDayKey } from "@/lib/todo"
import { dayLoad, type PlanEvent, type PlanTask } from "./planDay"

export interface Suggestion {
  id: string
  task: PlanTask
  start: Date
  end: Date
}

interface Options {
  /** En çok kaç öneri. */
  max?: number
  /** Bir önerinin süresi (dk). */
  minutes?: number
}

/**
 * Yer bekleyen görevlere boş saat önerir: bugünden haftanın sonuna, mesaideki boşluklar (öğle arası
 * ve izinli gün hariç) `minutes`lik dilimlere bölünür, görevler sırayla yerleşir. Üretim yok, saf
 * hesap; aynı girdiler aynı öneriyi verir.
 */
export function suggestSlots(
  tasks: readonly PlanTask[],
  events: readonly PlanEvent[],
  days: readonly Date[],
  now: Date,
  { max = 3, minutes = 60 }: Options = {},
): Suggestion[] {
  const todayKey = localDayKey(now)
  const out: Suggestion[] = []
  let next = 0
  for (const day of days) {
    const key = localDayKey(day)
    if (key < todayKey || dayLoad(events, day).off) continue
    const windows = freeWindows(events, day, key === todayKey ? now : null, { min: minutes })
    for (const w of windows) {
      let cursor = w.start.getTime()
      while (cursor + minutes * 60_000 <= w.end.getTime()) {
        if (next >= tasks.length || out.length >= max) return out
        const task = tasks[next++]
        const start = new Date(cursor)
        const end = new Date(cursor + minutes * 60_000)
        out.push({ id: `${task.id}@${cursor}`, task, start, end })
        cursor = end.getTime()
      }
    }
  }
  return out
}

/**
 * Bir günde `minutes`lik işin başlayabileceği saatler: mesaideki boşlukların içinde, `step` dakikada
 * bir (öğle arası ve dolu saatler hariç; bugünse şimdiden sonrası).
 */
export function slotStarts(
  events: readonly PlanEvent[],
  day: Date,
  now: Date | null,
  minutes: number,
  step = 30,
): Date[] {
  const out: Date[] = []
  for (const w of freeWindows(events, day, now, { min: minutes })) {
    // Yarım saate hizala: 13:15'te açılan boşluğun ilk seçeneği 13:30.
    const first = Math.ceil(w.start.getTime() / (step * 60_000)) * step * 60_000
    for (let t = first; t + minutes * 60_000 <= w.end.getTime(); t += step * 60_000)
      out.push(new Date(t))
  }
  return out
}

export interface Placed<T> {
  item: T
  lane: number
  lanes: number
}

/** Örtüşen blokları yan yana şeritlere dizer (takvim ızgarası): her küme kendi şerit sayısını alır. */
export function layoutLanes<T extends { start: Date; end: Date }>(
  items: readonly T[],
): Placed<T>[] {
  const sorted = [...items].sort(
    (a, b) => a.start.getTime() - b.start.getTime() || b.end.getTime() - a.end.getTime(),
  )
  const out: Placed<T>[] = []
  let cluster: Placed<T>[] = []
  let ends: number[] = []
  let clusterEnd = -Infinity
  const flush = () => {
    for (const p of cluster) p.lanes = ends.length
    out.push(...cluster)
    cluster = []
    ends = []
  }
  for (const item of sorted) {
    if (item.start.getTime() >= clusterEnd) flush()
    let lane = ends.findIndex((e) => e <= item.start.getTime())
    if (lane === -1) lane = ends.length
    ends[lane] = item.end.getTime()
    clusterEnd = Math.max(clusterEnd, item.end.getTime())
    cluster.push({ item, lane, lanes: 1 })
  }
  flush()
  return out
}
