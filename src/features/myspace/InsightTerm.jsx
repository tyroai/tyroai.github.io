import { InsightTip } from "@/features/myspace/InsightTip"
import { TONE } from "@/features/myspace/summaryTone"
import { cn } from "@/lib/utils"

export function InsightTerm({
  tone = "via",
  title,
  kicker,
  rows,
  limit,
  list,
  more,
  note,
  action,
  children,
}) {
  return (
    <InsightTip
      title={title}
      kicker={kicker}
      rows={rows}
      limit={limit}
      list={list}
      more={more}
      note={note}
      action={action}
    >
      <span
        role="button"
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key !== "Enter" && e.key !== " ") return
          e.preventDefault()
          const el = e.currentTarget
          queueMicrotask(() => el.click())
        }}
        className={cn(
          "cursor-pointer rounded-[0.35em] px-[0.1em] font-semibold underline decoration-current/40 decoration-dotted decoration-2 underline-offset-[0.24em] outline-none transition-colors [box-decoration-break:clone]",
          "hover:bg-brand/[0.08] focus-visible:ring-2 focus-visible:ring-brand/30 data-[state=open]:bg-brand/[0.1]",
          TONE[tone],
        )}
      >
        {children}
      </span>
    </InsightTip>
  )
}
