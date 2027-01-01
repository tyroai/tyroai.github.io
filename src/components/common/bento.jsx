import { Link } from "react-router-dom"
import { HugeiconsIcon } from "@hugeicons/react"
import ArrowUpRight01Icon from "@hugeicons/core-free-icons/ArrowUpRight01Icon"
import { useLocale } from "@/hooks/useLocale"
import { cn } from "@/lib/utils"


export function BentoCard({ as: Tag = "section", children, className, ...rest }) {
  return (
    <Tag
      {...rest}
      className={cn("ms-surface relative flex min-w-0 flex-col rounded-[1.75rem] p-5", className)}
    >
      {children}
    </Tag>
  )
}

export function BentoTitle({ as: Tag = "h3", children, icon, action, className }) {
  return (
    <div className={cn("flex min-h-7 items-center justify-between gap-2", className)}>
      <Tag className="flex min-w-0 items-center text-[0.8125rem] font-medium text-muted-foreground">
        {children}
      </Tag>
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

const KPI =
  "ms-surface group/kpi relative flex min-w-0 flex-col rounded-[1.75rem] p-5 text-left outline-none transition focus-visible:ring-2 focus-visible:ring-brand/40 hover:bg-accent/30"

export function KpiButton({ onClick, label, className, children, ...rest }) {
  return (
    <button
      type="button"
      {...rest}
      onClick={onClick}
      aria-label={label}
      className={cn(
        KPI,
        "aria-pressed:bg-[color-mix(in_oklab,var(--card),var(--brand-text)_5%)] aria-pressed:ring-2 aria-pressed:ring-brand/45",
        className,
      )}
    >
      {children}
    </button>
  )
}

export function KpiLink({ to, onClick, label, className, children, ...rest }) {
  return (
    <Link {...rest} to={to} onClick={onClick} aria-label={label} className={cn(KPI, className)}>
      {children}
    </Link>
  )
}

export function CardArrow({ to, label, onClick, className }) {
  return (
    <Link
      to={to}
      onClick={onClick}
      aria-label={label}
      title={label}
      className={cn(
        "-mr-1.5 grid size-7 shrink-0 place-items-center rounded-full text-muted-foreground outline-none transition hover:bg-accent hover:text-foreground focus-visible:ring-2 focus-visible:ring-brand/40 [@media(pointer:coarse)]:size-11",
        className,
      )}
    >
      <HugeiconsIcon icon={ArrowUpRight01Icon} className="size-4" strokeWidth={2} />
    </Link>
  )
}

export function Skel({ className }) {
  return <span aria-hidden="true" className={cn("ms-skeleton block rounded-full", className)} />
}

export function SkelLine({ text = "text-[0.75rem] leading-snug", width = "w-24", className }) {
  return (
    <span aria-hidden="true" className={cn("relative block", text, width, className)}>
      <span className="invisible">&nbsp;</span>
      <span className="ms-skeleton absolute inset-x-0 top-1/2 block h-3 -translate-y-1/2 rounded-full" />
    </span>
  )
}

export function KpiUnavailable({ label, big = "text-[2.5rem]", className }) {
  return (
    <div className={cn("mt-auto pt-6", className)}>
      { }
      <span
        className={cn(
          big,
          "block font-medium leading-none tracking-[-0.03em] text-muted-foreground/50",
        )}
      >
        —
      </span>
      <p className="mt-2 text-[0.75rem] leading-snug text-muted-foreground">{label}</p>
    </div>
  )
}

export function Eyebrow({ children, className, lang }) {
  const { locale } = useLocale()
  return (
    <span
      lang={lang ?? locale}
      className={cn(
        "inline-flex items-center gap-1.5 text-[0.6875rem] font-semibold uppercase tracking-[0.12em] text-muted-foreground",
        className,
      )}
    >
      <span aria-hidden="true" className="size-1.5 rounded-full bg-brand" />
      {children}
    </span>
  )
}

export function BentoNotice({ tone = "muted", children, className }) {
  return (
    <p
      className={cn(
        "rounded-xl px-3.5 py-2.5 text-[0.75rem] leading-snug",
        tone === "warn"
          ? "bg-amber-500/10 text-amber-800 dark:text-amber-300"
          : "bg-muted/60 text-muted-foreground",
        className,
      )}
    >
      {children}
    </p>
  )
}
