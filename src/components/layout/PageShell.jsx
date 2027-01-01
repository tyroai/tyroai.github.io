import { cn } from "@/lib/utils"

export function PageShell({ as: Tag = "div", notch = true, className, children, ...props }) {
  return (
    <Tag
      data-page-shell=""
      className={cn(
        "mx-auto w-full max-w-[96rem] px-gutter pt-page pb-section shortest:pt-4",
        notch && "myspace-gutter",
        className,
      )}
      {...props}
    >
      {children}
    </Tag>
  )
}
