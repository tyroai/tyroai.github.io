import { useCallback, useEffect, useRef, useState } from "react"
import { useMsal } from "@azure/msal-react"
import { isMsalConfigured } from "@/lib/msal"
import { graphGet, STATUS, browserTimeZone, parseGraphDateTime } from "@/lib/graph"

const cache = new Map()

const listeners = new Set()
export function calendarChanged() {
  cache.clear()
  listeners.forEach((fn) => fn())
}
const TTL_MS = 5 * 60 * 1000

export function clearCalendarCache() {
  cache.clear()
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
].join(",")

const EMPTY_PEOPLE = []

function rangeKey(accountId, start, end, people) {
  const who = people.map((p) => p.address.toLowerCase()).sort().join(",")
  return `${accountId}::${start.toISOString()}::${end.toISOString()}::${who}`
}


export function useCalendarEvents(start, end, enabled = true, people = EMPTY_PEOPLE) {
  const { instance, accounts } = useMsal()
  const account = accounts[0]
  const [state, setState] = useState({ status: "loading", events: [] })
  const [nonce, setNonce] = useState(0)
  const seq = useRef(0)

  const startIso = start?.toISOString()
  const endIso = end?.toISOString()

  const signedIn = isMsalConfigured && Boolean(account)

  useEffect(() => {
    if (!enabled || !signedIn || !startIso || !endIso) return
    const key = rangeKey(account.homeAccountId, new Date(startIso), new Date(endIso), people)
    const hit = cache.get(key)
    if (hit && Date.now() - hit.at < TTL_MS && nonce === hit.nonce) {
      setState(hit.value)
      return
    }

    let cancelled = false
    const mySeq = ++seq.current
    setState((prev) => (prev.events.length ? prev : { status: "loading", events: [] }))
    ;(async () => {
      const params = new URLSearchParams({
        startDateTime: startIso,
        endDateTime: endIso,
        $select: SELECT,
        $top: "100",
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
          graphGet(instance, account, {
            path: src.path,
            scopes: src.scopes,
            headers: { Prefer: `outlook.timezone="${browserTimeZone()}"` },
          }).then((res) => ({ ...src, res })),
        ),
      )
      if (cancelled || mySeq !== seq.current) return

      const mine = results[0]
      if (mine.res.status !== STATUS.ready) {
        const value = { status: mine.res.status, events: [], error: mine.res.error, unreachable: [] }
        setState(value)
        return
      }

      const unreachable = results
        .slice(1)
        .filter((r) => r.res.status !== STATUS.ready)
        .map((r) => r.person)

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
          isOnlineMeeting: Boolean(e.isOnlineMeeting),
          onlineMeetingProvider: e.onlineMeetingProvider ?? null,
          joinUrl: e.onlineMeeting?.joinUrl ?? null,
          organizer: e.organizer?.emailAddress?.name ?? "",
          organizerAddress: e.organizer?.emailAddress?.address ?? "",
          myResponse: e.responseStatus?.response ?? "none",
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

      const value = { status: STATUS.ready, events, unreachable }
      cache.set(key, { at: Date.now(), value, nonce })
      setState(value)
    })()

    return () => {
      cancelled = true
    }
  }, [instance, account, signedIn, startIso, endIso, nonce, enabled, people])

  const refresh = useCallback(() => setNonce((n) => n + 1), [])
  useEffect(() => {
    listeners.add(refresh)
    return () => void listeners.delete(refresh)
  }, [refresh])
  if (!signedIn) return { status: STATUS.unauthenticated, events: [], unreachable: [], refresh }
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
      set.add(
        `${cursor.getFullYear()}-${cursor.getMonth()}-${cursor.getDate()}`,
      )
      cursor.setDate(cursor.getDate() + 1)
    }
  }
  return set
}
