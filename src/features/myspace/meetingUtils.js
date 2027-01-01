import { getDateTimeFormat } from "@/lib/intl-cache"
import { setPendingAsk, requestOpenChat } from "@/lib/chatBus"
import { OPTS_DAY_FULL, OPTS_TIME } from "./cardFormats"

export function duration(event, t) {
  if (event.isAllDay) return t("calendar.allDay")
  const minutes = Math.round((event.end - event.start) / 60000)
  if (minutes < 60) return t("calendar.durationMinutes", { minutes })
  const hours = Math.floor(minutes / 60)
  const rest = minutes % 60
  if (!rest) return t("calendar.durationHours", { hours })
  return t("calendar.durationHoursMinutes", { hours, minutes: rest })
}

export function isImminent(event, now) {
  return event.start.getTime() - now <= 15 * 60000 && event.end.getTime() > now
}


export const HORIZON_DAYS = 7
export const MAX_FACES = 3

export function prepareMeeting(event, t, locale, extra = null) {
  const timeFmt = getDateTimeFormat(locale, OPTS_TIME)
  const base = t("calendar.preparePrompt", {
    title: event.subject || t("calendar.noSubject"),
    date: getDateTimeFormat(locale, OPTS_DAY_FULL).format(event.start),
    time: `${timeFmt.format(event.start)} - ${timeFmt.format(event.end)}`,
    organizer: event.organizer || "—",
  })
  setPendingAsk({
    question: extra ? `${base}\n\n${extra}` : base,
    agent: "tyroOffice",
  })
  requestOpenChat({ focusComposer: true })
}
