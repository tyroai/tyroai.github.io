import { HugeiconsIcon } from "@hugeicons/react"
import { useLocale } from "@/hooks/useLocale"
import { cn } from "@/lib/utils"


export function ProfileCard({ className, children }) {
  return (
    <section className={cn("rounded-2xl bg-muted/40 dark:bg-white/[0.04]", className)}>
      {children}
    </section>
  )
}

export function CardHead({ icon, title, subtitle, action }) {
  return (
    <div className="flex flex-wrap items-start gap-3 border-b border-border/60 px-4 py-3.5 sm:gap-3">
      <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-brand-soft/60 text-brand-deep">
        <HugeiconsIcon icon={icon} className="size-[1.125rem]" strokeWidth={1.7} />
      </span>
      <div className="min-w-0 flex-1">
        <h2 className="text-[0.9375rem] font-semibold leading-tight tracking-tight">{title}</h2>
        {subtitle ? (
          <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">{subtitle}</p>
        ) : null}
      </div>
      {action ? <div className="shrink-0">{action}</div> : null}
    </div>
  )
}

export function Eyebrow({ children, className }) {
  const { locale } = useLocale()
  return (
    <p
      lang={locale}
      className={cn(
        "text-[0.625rem] font-semibold uppercase tracking-[0.14em] text-muted-foreground/70",
        className,
      )}
    >
      {children}
    </p>
  )
}

export function Block({ label, hint, children, className }) {
  return (
    <div className={cn("space-y-3 px-5 py-4", className)}>
      {label ? (
        <div className="space-y-1">
          <Eyebrow>{label}</Eyebrow>
          {hint ? (
            <p className="text-[0.6875rem] leading-relaxed text-muted-foreground/70">{hint}</p>
          ) : null}
        </div>
      ) : null}
      {children}
    </div>
  )
}

export function Choice({ selected, onClick, children, className, ariaLabel }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={selected}
      aria-label={ariaLabel}
      className={cn(
        "group flex min-h-11 items-center gap-2.5 rounded-xl border px-3 py-2 text-left text-[0.8125rem] transition",
        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40",
        selected
          ? "border-brand/50 bg-brand-soft/40 font-medium text-foreground shadow-sm dark:bg-brand/15"
          : "border-border bg-card text-foreground/80 hover:border-brand/30 hover:bg-foreground/[0.03]",
        className,
      )}
    >
      {children}
    </button>
  )
}

const PILL_TONE = {
  success: "bg-success/10 text-success",
  warn: "bg-warning/15 text-[var(--warning-foreground)] dark:text-warning",
  brand: "bg-brand-soft/60 text-brand-deep",
  muted: "border border-border bg-muted/40 text-muted-foreground",
}

export function Pill({ tone = "muted", icon, children, className, title }) {
  return (
    <span
      title={title}
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[0.6875rem] font-medium leading-none",
        PILL_TONE[tone] ?? PILL_TONE.muted,
        className,
      )}
    >
      {icon ? <HugeiconsIcon icon={icon} className="size-3.5 shrink-0" strokeWidth={2} /> : null}
      {children}
    </span>
  )
}

export function CodeChip({ children, className, title }) {
  return (
    <span
      title={title}
      className={cn(
        "inline-flex max-w-full items-center rounded-md border border-border/70 bg-muted/40 px-2 py-1 font-mono text-[0.71875rem] leading-none break-all",
        className,
      )}
    >
      {children}
    </span>
  )
}
