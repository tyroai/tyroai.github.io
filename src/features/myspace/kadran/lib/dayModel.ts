import { WORK_HOURS } from "@/lib/workHours"

export type Kind = "meet" | "focus" | "task" | "trip"
export type TyroStatus = "ok" | "wait" | "plan"

export interface CalEvent {
  id: string
  subject: string
  start: Date
  end: Date
  isAllDay?: boolean
  owner?: unknown
  myResponse?: string
  showAs?: string | null
  location?: string
  isOnlineMeeting?: boolean
  joinUrl?: string | null
  webLink?: string | null
  organizer?: string
  seriesMasterId?: string | null
  attendees?: { name: string }[]
}

export interface FocusTask {
  id: string
  listId?: string
  title: string
  done?: boolean
  overdue?: boolean
}

export interface DayItem {
  id: string
  kind: Kind
  title: string
  meta: string
  start: number
  end: number
  done?: boolean
  prop?: boolean
  untimed?: boolean
  invite?: boolean
  people?: number
  joinUrl?: string | null
  webLink?: string | null
  after?: boolean
  late?: boolean
  lane?: number
  lanes?: number
  conflict?: string | null
  group?: string[] | null
  online?: boolean
  source?:
    { type: "event"; id: string; respondId: string } | { type: "task"; id: string; listId?: string }
}

export type TyroAct =
  | { type: "addFocus"; item: string }
  | { type: "ask"; prompt: string }
  | { type: "open"; href: string }

export interface TyroItem {
  id: string
  at: number
  title: string
  meta: string
  status: TyroStatus
  act?: TyroAct
  actLabel?: string
}

export interface DayModel {
  items: DayItem[]
  tyro: TyroItem[]
  work: { start: number; end: number }
  night: number
  weekend?: boolean
}

type Translate = (key: string, vars?: Record<string, string | number>) => string

export const WORK = {
  start: Math.round(WORK_HOURS.from * 60),
  end: Math.round(WORK_HOURS.to * 60),
}
export const NIGHT = 20 * 60

const minutesOf = (d: Date, day: Date): number => {
  const ms = d.getTime() - new Date(day.getFullYear(), day.getMonth(), day.getDate()).getTime()
  return Math.round(ms / 60_000)
}

export function hhmm(m: number): string {
  const r = Math.round(m)
  return `${String(Math.floor(r / 60) % 24).padStart(2, "0")}:${String(((r % 60) + 60) % 60).padStart(2, "0")}`
}

const FOCUS = /^(odak|focus)\b|focus time|odak zaman/i

export const isFocusEvent = (e: Pick<CalEvent, "subject">): boolean => FOCUS.test(e.subject ?? "")

export const isInvite = (e: Pick<CalEvent, "myResponse">): boolean =>
  e.myResponse === "notResponded"

function meetMeta(e: CalEvent, t: Translate): string {
  if (isInvite(e)) return t("kadran.meta.invite")
  const n = (e.attendees?.length ?? 0) || 0
  if (e.isOnlineMeeting) return n > 1 ? t("kadran.meta.teamsPeople", { n }) : "Teams"
  return e.location || e.organizer || ""
}

export function laneOf(list: DayItem[]): void {
  const sorted = list.slice().sort((a, b) => a.start - b.start || b.end - a.end)
  let cluster: DayItem[] = []
  let end = -1
  const flush = () => {
    const ends: number[] = []
    for (const x of cluster) {
      let l = ends.findIndex((e) => e <= x.start)
      if (l < 0) {
        l = ends.length
        ends.push(0)
      }
      ends[l] = x.end
      x.lane = l
    }
    for (const x of cluster) x.lanes = Math.min(ends.length, 3)
  }
  for (const x of sorted) {
    if (cluster.length && x.start >= end) {
      flush()
      cluster = []
      end = -1
    }
    cluster.push(x)
    end = Math.max(end, x.end)
  }
  if (cluster.length) flush()
}

export function markOverlaps(items: DayItem[]): void {
  const arcs = items.filter((x) => x.kind !== "task")
  for (const x of items) {
    x.lane = 0
    x.lanes = 1
    x.conflict = null
    x.group = null
  }
  laneOf(arcs)
  for (const x of arcs) {
    const o = arcs.filter(
      (y) => y !== x && !y.prop && !x.prop && y.start < x.end && x.start < y.end,
    )
    if (o.length) x.conflict = o.map((y) => y.title.split(" · ")[0]).join(", ")
  }
  const tasks = items.filter((x) => x.kind === "task")
  for (const x of tasks) {
    const g = tasks.filter((y) => Math.abs(y.start - x.start) <= 10)
    if (g.length > 1) x.group = g.map((y) => y.id)
  }
}

export interface BuildInput {
  events: CalEvent[] | null | undefined
  tasks: FocusTask[] | null | undefined
  day: Date
  t: Translate
  focusWindow?: { start: number; end: number } | null
  now?: number
}

const PREP_PEOPLE = 3

export function buildDay({ events, tasks, day, t, focusWindow = null, now }: BuildInput): DayModel {
  const items: DayItem[] = []
  for (const e of events ?? []) {
    if (e.owner || e.isAllDay || e.myResponse === "declined") continue
    const start = minutesOf(e.start, day)
    const end = minutesOf(e.end, day)
    if (end <= 0 || start >= 24 * 60) continue
    const focus = isFocusEvent(e)
    items.push({
      id: `e:${e.id}`,
      kind: focus ? "focus" : "meet",
      title: e.subject || t("kadran.untitled"),
      meta: focus ? t("kadran.meta.focus") : meetMeta(e, t),
      start: Math.max(0, start),
      end: Math.min(24 * 60, Math.max(end, start + 5)),
      invite: !focus && isInvite(e),
      people: e.attendees?.length ?? 0,
      joinUrl: e.joinUrl ?? null,
      online: Boolean(e.isOnlineMeeting || e.joinUrl),
      webLink: e.webLink ?? null,
      source: { type: "event", id: e.id, respondId: e.seriesMasterId ?? e.id },
    })
  }
  for (const task of tasks ?? []) {
    if (task.overdue) continue
    items.push({
      id: `t:${task.id}`,
      kind: "task",
      title: task.title || t("kadran.untitled"),
      meta: t("kadran.meta.todoToday"),
      start: WORK.end,
      end: WORK.end,
      done: Boolean(task.done),
      untimed: true,
      source: { type: "task", id: task.id, listId: task.listId },
    })
  }
  const tyro: TyroItem[] = []
  if (focusWindow) {
    const id = "p:focus"
    items.push({
      id,
      kind: "focus",
      title: t("kadran.tyro.focusTitle"),
      meta: t("kadran.meta.proposal"),
      start: focusWindow.start,
      end: focusWindow.end,
      prop: true,
    })
    tyro.push({
      id: "a:focus",
      at: focusWindow.start,
      title: t("kadran.tyro.focusSuggest", {
        from: hhmm(focusWindow.start),
        to: hhmm(focusWindow.end),
      }),
      meta: t("kadran.tyro.focusMeta"),
      status: "wait",
      act: { type: "addFocus", item: id },
      actLabel: "kadran.act.add",
    })
  }
  items.sort((a, b) => a.start - b.start)
  const prep =
    now == null
      ? null
      : items.find(
          (x) =>
            x.kind === "meet" && !x.invite && (x.people ?? 0) >= PREP_PEOPLE && x.start > now + 10,
        )
  if (prep) {
    const title = prep.title.split(" · ")[0]
    tyro.push({
      id: `a:prep:${prep.id}`,
      at: Math.max(0, prep.start - 30),
      title: t("kadran.tyro.prep", { title }),
      meta: t("kadran.tyro.prepMeta", { time: hhmm(prep.start) }),
      status: "plan",
      act: { type: "ask", prompt: t("kadran.tyro.prepPrompt", { title }) },
      actLabel: "kadran.act.prepare",
    })
  }
  tyro.sort((a, b) => a.at - b.at)
  for (const x of items) {
    x.after = x.kind === "meet" && x.end > WORK.end + 5
    x.late = x.kind === "meet" && x.start >= NIGHT
  }
  markOverlaps(items)
  const wd = day.getDay()
  return { items, tyro, work: { ...WORK }, night: NIGHT, weekend: wd === 0 || wd === 6 }
}

const nowRank = (x: DayItem) => (x.kind === "meet" ? (x.invite ? 1 : 0) : 2)
const byNow = (a: DayItem, b: DayItem) =>
  nowRank(a) - nowRank(b) || b.start - a.start || a.end - b.end

export function nowGroup(model: DayModel, now: number): DayItem[] {
  const live = model.items.filter((x) => !x.prop && !x.done && !x.untimed)
  const on = live.filter((x) => x.kind !== "task" && x.start <= now && now < x.end)
  if (on.length) return on.sort(byNow)
  const first = live.find((x) => x.start > now)
  if (!first) return []
  return live
    .filter((x) => x.start > now && (x === first || (x.kind !== "task" && x.start < first.end)))
    .sort((a, b) => a.start - b.start || nowRank(a) - nowRank(b))
}

export function nextItem(model: DayModel, now: number): DayItem | null {
  return nowGroup(model, now)[0] ?? null
}

export function workState(model: DayModel, now: number) {
  const { start, end } = model.work
  const p = Math.max(0, Math.min(1, (now - start) / (end - start)))
  return {
    pc: +(p * 100).toFixed(1),
    done: now >= end,
    before: now < start,
    left: Math.max(0, Math.round(end - now)),
  }
}

export const byId = (model: DayModel, id: string): DayItem | TyroItem | undefined =>
  model.items.find((x) => x.id === id) ?? model.tyro.find((x) => x.id === id)
