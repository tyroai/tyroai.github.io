import { ModulePage } from "@/cbot/components/ModulePage"
import { CalendarView, useCalendarHeadline } from "@/cbot/modules/calendar"

export function CalendarPage() {
  return <ModulePage pageId="cbot-calendar" coverage="calendar" View={CalendarView} useHeadline={useCalendarHeadline} />
}
