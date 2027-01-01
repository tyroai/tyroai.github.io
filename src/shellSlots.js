import { lazy } from "react"
import { registerWidgetSlot } from "@/lib/widgetSlots"


registerWidgetSlot(
  "tyro-welcome",
  lazy(() =>
    import("@/features/myspace/welcome/WelcomeCard").then((m) => ({ default: m.WelcomeCard })),
  ),
)
registerWidgetSlot(
  "tyro-kadran",
  lazy(() =>
    import("@/features/myspace/kadran/KadranCard").then((m) => ({ default: m.KadranCard })),
  ),
)
registerWidgetSlot(
  "calendar-meeting-dialog",
  lazy(() =>
    import("@/features/calendar/LazyMeetingDialog").then((m) => ({ default: m.LazyMeetingDialog })),
  ),
)
registerWidgetSlot(
  "calendar-task-dialog",
  lazy(() =>
    import("@/features/calendar/LazyTaskDialog").then((m) => ({ default: m.LazyTaskDialog })),
  ),
)
registerWidgetSlot(
  "calendar-narrate",
  lazy(() =>
    import("@/features/calendar/narrate/NarrateSlot").then((m) => ({ default: m.NarrateSlot })),
  ),
)
registerWidgetSlot(
  "section-nav:rm",
  lazy(() => import("@/features/rm/nav/RmSidebarNav")),
)
registerWidgetSlot(
  "section-nav:tibot",
  lazy(() => import("@/features/tibotreport/nav/TibotSidebarNav")),
)
