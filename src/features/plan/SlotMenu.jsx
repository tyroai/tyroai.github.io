import { HugeiconsIcon } from "@hugeicons/react"
import CalendarAdd01Icon from "@hugeicons/core-free-icons/CalendarAdd01Icon"
import TaskDone01Icon from "@hugeicons/core-free-icons/TaskDone01Icon"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { useLocale } from "@/hooks/useLocale"

export function SlotMenu({ at, onClose, onMeeting, onTask }) {
  const { t } = useLocale()
  return (
    <DropdownMenu open onOpenChange={(o) => !o && onClose()}>
      <DropdownMenuTrigger asChild>
        <span
          className="pg-slot-anchor"
          style={{ top: at.y, insetInlineStart: at.x }}
          aria-hidden="true"
        />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" className="w-56">
        <DropdownMenuLabel>{at.label}</DropdownMenuLabel>
        <DropdownMenuItem onSelect={() => onMeeting(at.key, at.minute)}>
          <HugeiconsIcon icon={CalendarAdd01Icon} />
          {t("plan.slot.meeting")}
        </DropdownMenuItem>
        <DropdownMenuItem onSelect={() => onTask(at.key)}>
          <HugeiconsIcon icon={TaskDone01Icon} />
          {t("plan.slot.task")}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
