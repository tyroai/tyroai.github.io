import { Link } from "react-router-dom"
import { HugeiconsIcon } from "@hugeicons/react"
import { cn } from "@/lib/utils"

export function WidgetFrame({
  id,
  title,
  shortTitle,
  heading,
  icon,
  action,
  pager,
  busy,
  tour,
  personal = false,
  className,
  children,
}) {
  return (
    <section
      data-widget={id}
      data-tour={tour}
      data-private={personal ? "" : undefined}
      aria-label={title}
      aria-busy={busy || undefined}
      className={cn(
        "ms-surface @container/widget relative flex min-h-0 min-w-0 flex-col overflow-hidden rounded-[1.75rem] p-5",
        className,
      )}
    >
      <header className="flex min-h-7 items-center justify-between gap-2">
        <h3 className="flex min-w-0 items-center gap-2 text-[0.8125rem] font-medium text-muted-foreground">
          {icon && (
            <HugeiconsIcon
              icon={icon}
              className="widget-frame-icon size-4 shrink-0 text-brand"
              strokeWidth={1.8}
            />
          )}
          {
}
          {heading ?? (
            <span className={cn("truncate", shortTitle && "@max-[16rem]/widget:hidden")}>
              {title}
            </span>
          )}
          {shortTitle && !heading && (
            <span className="hidden truncate @max-[16rem]/widget:inline">{shortTitle}</span>
          )}
        </h3>
        {pager || action ? (
          <span className="flex shrink-0 items-center gap-1">
            {pager}
            {action}
          </span>
        ) : null}
      </header>
      {children}
    </section>
  )
}

export function FrameAction({ children, className, ...rest }) {
  const Tag = rest.to ? Link : rest.href ? "a" : "button"
  return (
    <Tag
      {...(Tag === "button" ? { type: "button" } : {})}
      {...rest}
      className={cn(
        "relative inline-flex h-7 shrink-0 items-center gap-1 rounded-full px-2.5 pointer-coarse:after:absolute pointer-coarse:after:-inset-y-2.5 pointer-coarse:after:inset-x-0 text-[0.75rem] font-medium text-muted-foreground transition hover:bg-accent hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40",
        className,
      )}
    >
      {children}
    </Tag>
  )
}
