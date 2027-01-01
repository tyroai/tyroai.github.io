import { HugeiconsIcon } from "@hugeicons/react"
import { cn } from "@/lib/utils"

export function Card({ children, className, as: Tag = "section", ...rest }) {
  return (
    <Tag
      {...rest}
      className={cn("ms-surface relative flex min-w-0 flex-col rounded-[1.75rem] p-5", className)}
    >
      {children}
    </Tag>
  )
}

export function CardTitle({ children, icon, leadingIcon, action }) {
  return (
    <div className="flex min-h-7 items-center justify-between gap-2">
      <h3 className="flex min-w-0 items-center gap-2 text-[0.8125rem] font-medium text-muted-foreground">
        {
}
        {leadingIcon && (
          <HugeiconsIcon
            icon={leadingIcon}
            className="widget-frame-icon size-4 shrink-0 text-brand"
            strokeWidth={1.8}
          />
        )}
        {children}
      </h3>
      {action ??
        (icon && (
          <HugeiconsIcon
            icon={icon}
            className="size-4 shrink-0 text-muted-foreground/50"
            strokeWidth={1.8}
          />
        ))}
    </div>
  )
}
