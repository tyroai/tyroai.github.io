import { STATUS, graphPostNoContent, requestGraphScopes } from "@/lib/graph"

const RSVP_SCOPES = ["Calendars.ReadWrite"]
export const RSVP_ACTIONS = ["accept", "tentativelyAccept", "decline"]
export const RSVP_RESULT = {
  accept: "accepted",
  tentativelyAccept: "tentativelyAccepted",
  decline: "declined",
}

export function pendingInvites(events, now) {
  const seen = new Set()
  const out = []
  const open = (events ?? [])
    .filter((e) => !e.owner && e.myResponse === "notResponded" && e.end?.getTime() > now)
    .sort((a, b) => a.start - b.start)
  for (const e of open) {
    const key = e.seriesMasterId ?? e.id
    if (seen.has(key)) continue
    seen.add(key)
    out.push({ ...e, series: Boolean(e.seriesMasterId), respondId: key })
  }
  return out
}

export async function respondToInvite(instance, account, eventId, action) {
  if (!RSVP_ACTIONS.includes(action)) return { status: STATUS.error, error: "action" }
  const send = () =>
    graphPostNoContent(instance, account, {
      path: `/me/events/${encodeURIComponent(eventId)}/${action}`,
      scopes: RSVP_SCOPES,
      body: { sendResponse: true },
    })
  const first = await send()
  if (first.status !== STATUS.denied || first.httpStatus) return first
  const granted = await requestGraphScopes(instance, account, RSVP_SCOPES)
  return granted ? send() : first
}
