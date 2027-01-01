import { HugeiconsIcon } from "@hugeicons/react"
import { useLocale } from "@/hooks/useLocale"
import { cn } from "@/lib/utils"
import { MARK_LOOK } from "./rail/markLook"

const MARKS = [
  { key: "pinned", when: (p) => p.pinned },
  { key: "flagged", when: (p) => p.flag === "flagged" },
  { key: "complete", when: (p) => p.flag === "complete" },
  { key: "high", when: (p) => p.importance === "high" },
  { key: "low", when: (p) => p.importance === "low" },
]

export function FeedMarks({ post, className }) {
  const { t } = useLocale()
  const marks = MARKS.filter((m) => m.when(post))
  if (!marks.length) return null
  return (
    <span className={cn("inline-flex flex-wrap items-center gap-1", className)}>
      {marks.map((m) => (
        <span
          key={m.key}
          title={t(`feed.mark.${m.key}`)}
          className={cn(
            "inline-flex shrink-0 items-center rounded-md px-1 py-px leading-4",
            MARK_LOOK[m.key].tone,
          )}
        >
          <HugeiconsIcon
            icon={MARK_LOOK[m.key].icon}
            className="size-3"
            strokeWidth={2.2}
            aria-hidden="true"
          />
          <span className="sr-only">{t(`feed.mark.${m.key}`)}</span>
        </span>
      ))}
    </span>
  )
}
