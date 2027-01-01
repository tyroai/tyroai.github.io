
export const LATE_MINUTES = [5, 10, 15]
export const LATE_WINDOW_MS = 15 * 60_000
export const LATE_MAX_ATTENDEES = 20
export const LATE_UNDO_MS = 8_000

export function canSendLate(event, now, me = "") {
  if (!event?.start || !event?.end || event.owner || event.isAllDay) return false
  if (event.myResponse === "organizer" || event.myResponse === "declined") return false
  const organizer = (event.organizerAddress ?? "").trim().toLowerCase()
  if (!organizer || organizer === me.trim().toLowerCase()) return false
  if ((event.attendees ?? []).length > LATE_MAX_ATTENDEES) return false
  const start = event.start.getTime()
  return now >= start - LATE_WINDOW_MS && now <= start + LATE_WINDOW_MS && now < event.end.getTime()
}

export function lateMessage(event, minutes, t) {
  return {
    subject: t("calendar.late.subject", { subject: event.subject || t("calendar.noSubject") }),
    body: t("calendar.late.body", { n: minutes }),
  }
}

export function lateMail(event, { subject, body }) {
  return {
    message: {
      subject,
      body: { contentType: "Text", content: body },
      toRecipients: [
        {
          emailAddress: {
            address: event.organizerAddress,
            name: event.organizer || undefined,
          },
        },
      ],
    },
    saveToSentItems: true,
  }
}
