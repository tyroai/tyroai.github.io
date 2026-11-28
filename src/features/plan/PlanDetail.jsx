import { useNavigate } from "react-router-dom"
import { ActionButton } from "@/components/common/ActionButton"
import { BottomSheet } from "@/components/common/BottomSheet"
import { EventDetailCard } from "@/components/common/event-detail/EventDetailCard"
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog"
import { useLocale } from "@/hooks/useLocale"
import { HolidayList } from "./PlanHolidays"
import { LeaveDetail } from "./PlanLeave"
import { dayLong } from "./lib/planText"

function TaskDetail({ task, act, onClose }) {
  const { t, locale } = useLocale()
  const navigate = useNavigate()
  const rows = [
    [
      t("plan.detail.due"),
      task.dueKey ? dayLong(new Date(`${task.dueKey}T00:00:00`), locale) : t("plan.detail.noDue"),
    ],
    [
      t("plan.detail.importance"),
      task.importance === "high" ? t("plan.item.important") : t("plan.detail.normal"),
    ],
    task.note ? [t("plan.detail.note"), task.note] : null,
  ].filter(Boolean)
  return (
    <div className="pd" data-private="">
      <p className="pd-kind">{t("plan.item.task")} · To Do</p>
      <h3 className="pd-title">{task.title || "—"}</h3>
      <dl className="pd-rows">
        {rows.map(([label, value]) => (
          <div key={label}>
            <dt>{label}</dt>
            <dd>{value}</dd>
          </div>
        ))}
      </dl>
      <div className="pd-acts">
        <ActionButton
          tone="plain"
          onClick={() => {
            onClose()
            navigate("/todo")
          }}
        >
          {t("plan.detail.openTodo")}
        </ActionButton>
        <ActionButton
          onClick={() => {
            act.findSlot(task)
            onClose()
          }}
        >
          {t("plan.waiting.find")}
        </ActionButton>
        <ActionButton
          tone="prominent"
          onClick={() => {
            act.complete(task.id)
            onClose()
          }}
        >
          {t("plan.item.done")}
        </ActionButton>
      </div>
    </div>
  )
}

/**
 * Satırın ayrıntısı: toplantı, odak ve tüm gün kayıtlarında uygulamanın ortak toplantı kartı
 * (`EventDetailCard`: yanıt, katılımcılar, Katıl, Hazırlan); görevde kısa görev kartı. Geniş ekranda
 * pencere, telefonda alt çekmece. Kendi iznim (Self Servis) yalnız bilgi kartı.
 */
export function PlanDetail({ item, phone, now, act, onClose }) {
  const { t } = useLocale()
  const isTask = item?.kind === "task"
  const isLeave = item?.kind === "myLeave"
  const isHolidays = item?.kind === "holidays"
  const title = !item
    ? ""
    : isHolidays
      ? t("plan.holidays.title", { year: item.year })
      : item.title || "—"
  const label = isHolidays
    ? t("plan.legend.holiday")
    : t(isTask ? "plan.detail.task" : isLeave ? "plan.detail.leave" : "plan.detail.event")
  const live = item?.event ? item.event.start <= now && item.event.end > now : false
  const body = !item ? null : isTask ? (
    <TaskDetail task={item.task} act={act} onClose={onClose} />
  ) : isHolidays ? (
    <HolidayList year={item.year} />
  ) : isLeave ? (
    <LeaveDetail row={item} onClose={onClose} />
  ) : (
    <EventDetailCard event={item.event} live={live} onAnswered={onClose} />
  )
  if (phone)
    return (
      <BottomSheet
        open={Boolean(item)}
        onOpenChange={(o) => !o && onClose()}
        title={label}
        description={title}
        closeOnBack
      >
        {body}
      </BottomSheet>
    )
  return (
    <Dialog open={Boolean(item)} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="pd-window" aria-describedby={undefined}>
        <DialogTitle className="sr-only">{label}</DialogTitle>
        <DialogDescription className="sr-only">{title}</DialogDescription>
        {body}
      </DialogContent>
    </Dialog>
  )
}
