import { HugeiconsIcon } from "@hugeicons/react"
import ArrowRight01Icon from "@hugeicons/core-free-icons/ArrowRight01Icon"
import LinkSquare02Icon from "@hugeicons/core-free-icons/LinkSquare02Icon"
import { cn } from "@/lib/utils"

export function PanelFooterAction({
  as = "button",
  external = false,
  count,
  children,
  className,
  ...rest
}) {
  const Tag = as
  return (
    <Tag
      {...rest}
      {...(Tag === "button" ? { type: "button" } : {})}
      {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
      className={cn(
        "group/footer flex w-full shrink-0 items-center justify-center gap-2 px-4 py-3",
        "bg-foreground/[0.04] text-[0.75rem] font-medium text-foreground/[0.85]",
        "transition hover:bg-foreground/[0.08] hover:text-foreground",
        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-brand/40",
        "[min-height:max(2.25rem,36px)] [@media(pointer:coarse)]:min-h-11",
        className,
      )}
    >
      <span className="truncate">{children}</span>
      {count != null && count > 0 && (
        <span className="shrink-0 rounded-full bg-foreground/[0.08] px-1.5 py-0.5 text-[0.6875rem] font-semibold tabular-nums text-foreground/[0.65]">
          {count}
        </span>
      )}
      <HugeiconsIcon
        icon={external ? LinkSquare02Icon : ArrowRight01Icon}
        aria-hidden="true"
        className={cn(
          "size-3.5 shrink-0 text-foreground/[0.45] transition-transform group-hover/footer:text-foreground/[0.7]",
          !external && "group-hover/footer:translate-x-0.5",
        )}
        strokeWidth={2}
      />
    </Tag>
  )
}
