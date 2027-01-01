import { useState } from "react"
import { HugeiconsIcon } from "@hugeicons/react"
import Bookmark02Icon from "@hugeicons/core-free-icons/Bookmark02Icon"
import { ActionButton } from "@/components/common/ActionButton"
import { BottomSheet } from "@/components/common/BottomSheet"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { useReport } from "../ReportContext"
import { useSavedViews } from "../useSavedViews"
import { ViewsPanel } from "./ViewsPanel"

/** Kayıtlı görünümler düğmesi: açık olan kayıtlıysa düğme dolu durur. Telefonda çip ve çekmece. */
export function ViewsMenu({ query, filters, phone, tight }) {
  const { t } = useReport()
  const { active } = useSavedViews()
  const [open, setOpen] = useState(false)
  const title = t("tibotReport.views")
  const common = {
    "aria-label": active ? t("tibotReport.views.on", { v: active.name }) : title,
    "data-on": active ? "" : undefined,
  }
  const icon = <HugeiconsIcon icon={Bookmark02Icon} strokeWidth={1.9} aria-hidden="true" />
  const body = (
    <ViewsPanel
      key={open ? "open" : "closed"}
      query={query}
      filters={filters}
      onDone={() => setOpen(false)}
    />
  )
  if (phone)
    return (
      <>
        <button
          type="button"
          className="trp-chip trp-views-button"
          onClick={() => setOpen(true)}
          {...common}
        >
          {icon}
        </button>
        <BottomSheet open={open} onOpenChange={setOpen} title={title} closeOnBack>
          <div className="trp-root">{body}</div>
        </BottomSheet>
      </>
    )
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <ActionButton
          tone="soft"
          iconOnly={tight}
          title={tight ? title : undefined}
          className="trp-views-button"
          {...common}
        >
          {icon}
          {!tight && title}
        </ActionButton>
      </PopoverTrigger>
      <PopoverContent align="end" aria-label={title} className="w-auto p-4">
        <div className="trp-root trp-views-box">{body}</div>
      </PopoverContent>
    </Popover>
  )
}
