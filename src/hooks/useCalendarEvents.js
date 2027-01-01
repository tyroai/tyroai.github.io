import { useCallback, useEffect, useRef, useState } from "react"
import { useMsal } from "@azure/msal-react"
import { isMsalConfigured } from "@/lib/msal"
import { STATUS, browserTimeZone, parseGraphDateTime } from "@/lib/graph"
import { CALENDAR_PAGE_SIZE, getCalendarPages } from "@/lib/calendarPages"
import { teamsLinkIn } from "@/lib/teamsJoin"
import { worstEvents } from "@/dev/worstCase/calendarEvents"
import { onSessionClear } from "@/lib/sessionCache"
import { calendarSnapshot, keepStale, saveCalendarSnapshot } from "@/lib/homeSnapshots"
import { useRefreshEdge } from "@/hooks/useRefreshEdge"
import { onWake } from "@/lib/sleepMode"

const cache = new Map()
const TTL_MS = 10 * 60 * 1000
const RETRY = 2
const AUTO_RETRY_MS = 30 * 1000
const AUTO_RETRY_MAX = 4

const inflight = new Map()
let generation = 0

export function clearCalendarCache() {
  cache.clear()
  inflight.clear()
  generation += 1
}
onSessionClear(clearCalendarCache)

const listeners = new Set()
export function calendarChanged() {
  cache.clear()
  inflight.clear()
  listeners.forEach((fn) => fn())
}

const SELECT = [
  "id",
  "subject",
  "start",
  "end",
  "isAllDay",
  "isCancelled",
  "location",
  "attendees",
  "organizer",
  "isOnlineMeeting",
  "onlineMeetingProvider",
  "onlineMeeting",
  "webLink",
  "responseStatus",
  "bodyPreview",
  "seriesMasterId",
  "showAs",
  "sensitivity",
  "iCalUId",
].join(",")

const EMPTY_PEOPLE = []

export const eventsRange = (start, end) => `${start.toISOString()}|${end.toISOString()}`

function rangeKey(accountId, start, end, people) {
  const who = people
    .map((p) => p.address.toLowerCase())
    .sort()
    .join(",")
  return `${accountId}::${start.toISOString()}::${end.toISOString()}::${who}`
}

async function loadEvents(instance, account, startIso, endIso, people, range) {
  const params = new URLSearchParams({
    startDateTime: startIso,
    endDateTime: endIso,
    $select: SELECT,
    $top: String(CALENDAR_PAGE_SIZE),
    $orderby: "start/dateTime",
  })
  const sources = [
    { person: null, path: `/me/calendarView?${params.toString()}`, scopes: ["Calendars.Read"] },
    ...people.map((p) => ({
      person: p,
      path: `/users/${encodeURIComponent(p.address)}/calendarView?${params.toString()}`,
      scopes: ["Calendars.Read.Shared"],
    })),
  ]
  const results = await Promise.all(
    sources.map((src) =>
      getCalendarPages(instance, account, {
        path: src.path,
        scopes: src.scopes,
        retry: RETRY,
        headers: { Prefer: `outlook.timezone="${browserTimeZone()}"` },
      }).then((res) => ({ ...src, res })),
    ),
  )
  const mine = results[0]
  if (mine.res.status !== STATUS.ready) {
    const value = {
      status: mine.res.status,
      events: [],
      error: mine.res.error,
      detail: mine.res.detail,
      unreachable: [],
      range,
    }
    return { value, cacheable: false }
  }

  const unreachable = results
    .slice(1)
    .filter((r) => r.res.status !== STATUS.ready)
    .map((r) => ({ ...r.person, detail: r.res.detail }))

  const events = results
    .filter((r) => r.res.status === STATUS.ready)
    .flatMap((r) => (r.res.data.value ?? []).map((e) => ({ __raw: e, __owner: r.person })))
    .map(({ __raw: e, __owner }) => ({ ...e, __owner }))
    .filter((e) => !e.isCancelled)
    .map((e) => ({
      id: e.id,
      owner: e.__owner ?? null,
      subject: e.subject?.trim() || "",
      start: parseGraphDateTime(e.start),
      end: parseGraphDateTime(e.end),
      isAllDay: Boolean(e.isAllDay),
      location: e.location?.displayName?.trim() || "",
      isOnlineMeeting: Boolean(
        e.isOnlineMeeting || teamsLinkIn(e.bodyPreview) || teamsLinkIn(e.location?.displayName),
      ),
      onlineMeetingProvider: e.onlineMeetingProvider ?? null,
      joinUrl:
        e.onlineMeeting?.joinUrl ??
        teamsLinkIn(e.bodyPreview) ??
        teamsLinkIn(e.location?.displayName) ??
        null,
      organizer: e.organizer?.emailAddress?.name ?? "",
      organizerAddress: e.organizer?.emailAddress?.address ?? "",
      myResponse: e.responseStatus?.response ?? "none",
      seriesMasterId: e.seriesMasterId ?? null,
      showAs: e.showAs ?? null,
      sensitivity: e.sensitivity ?? "normal",
      uid: e.iCalUId ?? null,
      bodyPreview: (e.bodyPreview ?? "").trim(),
      attendees: (e.attendees ?? [])
        .filter((a) => a.type !== "resource")
        .map((a) => ({
          name: a.emailAddress?.name ?? a.emailAddress?.address ?? "",
          address: a.emailAddress?.address ?? "",
          response: a.status?.response ?? "none",
        }))
        .filter((a) => a.name),
      webLink: e.webLink ?? null,
    }))
    .filter((e) => e.start && e.end)
    .sort((a, b) => a.start - b.start)

  return { value: { status: STATUS.ready, events, unreachable, range }, cacheable: true }
}


export function useCalendarEvents(
  start,
  end,
  enabled = true,
  people = EMPTY_PEOPLE,
  { snapshot = false } = {},
) {
  const { instance, accounts } = useMsal()
  const account = accounts[0]
  const [state, setState] = useState(
    () =>
      (snapshot && enabled && isMsalConfigured && account && start && end
        ? calendarSnapshot(account.homeAccountId, rangeKey("", start, end, people))
        : null) ?? { status: "loading", events: [], range: null },
  )
  const [nonce, setNonce] = useState(0)
  const refreshed = useRefreshEdge(nonce)
  const seq = useRef(0)

  const startIso = start?.toISOString()
  const endIso = end?.toISOString()

  const signedIn = isMsalConfigured && Boolean(account)

  useEffect(() => {
    if (!enabled || !signedIn || !startIso || !endIso) return
    const from = new Date(startIso)
    const to = new Date(endIso)
    const key = rangeKey(account.homeAccountId, from, to, people)
    const range = eventsRange(from, to)
    if (refreshed()) cache.delete(key)
    const hit = cache.get(key)
    if (hit && Date.now() - hit.at < TTL_MS) {
      setState(hit.value)
      return
    }

    let cancelled = false
    const mySeq = ++seq.current
    setState((prev) =>
      prev.events.length || (prev.status === "loading" && prev.range === range)
        ? prev
        : { status: "loading", events: [], range },
    )
    let job = inflight.get(key)
    if (!job) {
      const gen = generation
      job = loadEvents(instance, account, startIso, endIso, people, range)
        .then(({ value, cacheable }) => {
          if (cacheable && gen === generation) cache.set(key, { at: Date.now(), value, nonce })
          return value
        })
        .finally(() => {
          if (inflight.get(key) === job) inflight.delete(key)
        })
      inflight.set(key, job)
    }
    const started = generation
    job.then((value) => {
      if (snapshot && value.status === STATUS.ready && started === generation)
        saveCalendarSnapshot(account.homeAccountId, rangeKey("", from, to, people), value)
      if (!cancelled && mySeq === seq.current)
        setState((prev) => keepStale(prev, value, (p) => p.events.length > 0))
    })

    return () => {
      cancelled = true
    }
  }, [instance, account, signedIn, startIso, endIso, nonce, refreshed, enabled, people, snapshot])

  const refresh = useCallback(() => setNonce((n) => n + 1), [])

  useEffect(() => {
    if (!enabled || !signedIn || !startIso || !endIso) return undefined
    return onWake(() => {
      const key = rangeKey(account.homeAccountId, new Date(startIso), new Date(endIso), people)
      const hit = cache.get(key)
      if (!hit || Date.now() - hit.at >= TTL_MS) refresh()
    })
  }, [enabled, signedIn, startIso, endIso, account, people, refresh])
  useEffect(() => {
    listeners.add(refresh)
    return () => listeners.delete(refresh)
  }, [refresh])

  const failed = state.status === STATUS.error || Boolean(state.refreshError)
  const autoTries = useRef(0)
  useEffect(() => {
    if (state.status === STATUS.ready) autoTries.current = 0
  }, [state.status])
  useEffect(() => {
    if (!failed) return undefined
    const again = () => {
      if (document.visibilityState !== "visible" || autoTries.current >= AUTO_RETRY_MAX) return
      autoTries.current += 1
      refresh()
    }
    const timer = setInterval(again, AUTO_RETRY_MS)
    window.addEventListener("focus", again)
    document.addEventListener("visibilitychange", again)
    return () => {
      clearInterval(timer)
      window.removeEventListener("focus", again)
      document.removeEventListener("visibilitychange", again)
    }
  }, [failed, refresh])
  const worst = import.meta.env.DEV ? worstEvents(startIso, endIso, people) : null
  if (worst) return { ...worst, refresh }
  if (!signedIn) {
    return { status: STATUS.unauthenticated, events: [], unreachable: [], range: null, refresh }
  }
  return { ...state, refresh }
}

export function groupEventsByDay(events, fromDay, dayCount) {
  const buckets = []
  for (let i = 0; i < dayCount; i++) {
    const day = new Date(fromDay)
    day.setDate(day.getDate() + i)
    day.setHours(0, 0, 0, 0)
    buckets.push({ day, events: [] })
  }
  for (const event of events) {
    const first = new Date(event.start)
    first.setHours(0, 0, 0, 0)
    const lastMoment = new Date(event.end.getTime() - (event.isAllDay ? 1 : 0))
    const last = new Date(lastMoment)
    last.setHours(0, 0, 0, 0)
    for (const bucket of buckets) {
      if (bucket.day >= first && bucket.day <= last) bucket.events.push(event)
    }
  }
  return buckets
}

export function daysWithEvents(events) {
  const set = new Set()
  for (const event of events) {
    const cursor = new Date(event.start)
    cursor.setHours(0, 0, 0, 0)
    const lastMoment = new Date(event.end.getTime() - (event.isAllDay ? 1 : 0))
    while (cursor <= lastMoment) {
      set.add(`${cursor.getFullYear()}-${cursor.getMonth()}-${cursor.getDate()}`)
      cursor.setDate(cursor.getDate() + 1)
    }
  }
  return set
}
