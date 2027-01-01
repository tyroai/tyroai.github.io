import { SLOT_MIN, parseSchedules } from "@/lib/commonTime"
import { STATUS, graphPost, requestGraphScopes } from "@/lib/graph"


export async function createMeeting(instance, account, body) {
  const scopes = ["Calendars.ReadWrite"]
  const send = () => graphPost(instance, account, { path: "/me/events", scopes, body })
  const first = await send()
  if (first.status !== STATUS.denied || first.httpStatus) return first
  return (await requestGraphScopes(instance, account, scopes)) ? send() : first
}

const utc = (ms) => ({ dateTime: new Date(ms).toISOString().slice(0, 19), timeZone: "UTC" })

export async function fetchSchedules(instance, account, { addresses, from, to }) {
  const res = await graphPost(instance, account, {
    path: "/me/calendar/getSchedule",
    scopes: ["Calendars.Read"],
    body: {
      schedules: addresses,
      startTime: utc(from),
      endTime: utc(to),
      availabilityViewInterval: SLOT_MIN,
    },
  })
  if (res.status === STATUS.ready) {
    return { status: "ready", schedules: parseSchedules(res.data?.value) }
  }
  return { status: res.status === STATUS.denied ? "denied" : "error" }
}
