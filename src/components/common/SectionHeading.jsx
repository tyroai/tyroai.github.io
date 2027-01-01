import { useLocale } from "@/hooks/useLocale"
import { cn } from "@/lib/utils"

export function Eyebrow({ children, className }) {
  const { locale } = useLocale()
  return (
    <span
      lang={locale}
      className={cn(
        "flex w-fit items-center gap-1.5 text-eyebrow uppercase text-muted-foreground",
        className,
      )}
    >
      <span aria-hidden="true" className="size-1.5 rounded-full bg-brand" />
      {children}
    </span>
  )
}

export function SectionHeading({ id, eyebrow, title, count, titleRef, className, children }) {
  return (
    <div className={cn("min-w-0", className)}>
      <Eyebrow>{eyebrow}</Eyebrow>
      <h2
        id={id}
        ref={titleRef}
        tabIndex={titleRef ? -1 : undefined}
        className="mt-2 flex items-baseline gap-2 text-page-title outline-none [overflow-wrap:anywhere]"
      >
        {title}
        {count != null && (
          <span className="text-body font-medium tabular-nums text-muted-foreground">{count}</span>
        )}
      </h2>
      {children}
    </div>
  )
}

export function PageHeading({ eyebrow, title, description, actions, id, className }) {
  return (
    <header className={cn("flex flex-wrap items-end gap-x-6 gap-y-3", className)}>
      <div className="min-w-0 flex-1">
        {eyebrow ? <Eyebrow>{eyebrow}</Eyebrow> : null}
        <h1 id={id} className="mt-2 text-page-title [overflow-wrap:anywhere]">
          {title}
        </h1>
        {description ? (
          <p className="mt-1.5 max-w-[60ch] text-body text-muted-foreground">{description}</p>
        ) : null}
      </div>
      {actions ? (
        <div className="flex shrink-0 flex-wrap items-center gap-controls">{actions}</div>
      ) : null}
    </header>
  )
}
