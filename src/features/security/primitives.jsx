import { cn } from "@/lib/utils"
import { SearchField } from "@/components/common/SearchField"


export function ValueChip({ children, className, title }) {
  return (
    <span
      title={title}
      className={cn(
        "inline-block max-w-full rounded-md bg-foreground/[0.045] px-1.5 py-0.5",
        "text-[0.75rem] leading-relaxed text-foreground/[0.82]",
        "tracking-[0.015em] tabular-nums [font-variant-ligatures:none]",
        "break-words dark:bg-white/[0.06]",
        className,
      )}
    >
      {children}
    </span>
  )
}

export function IdentityCell({ upn, className, size = "md", inline = false }) {
  const at = String(upn ?? "").indexOf("@")
  const local = at === -1 ? String(upn ?? "") : upn.slice(0, at)
  const domain = at === -1 ? "" : upn.slice(at)
  if (inline)
    return (
      <span
        className={cn("block min-w-0 truncate text-[0.8125rem] leading-5", className)}
        title={upn || undefined}
      >
        <span className="font-medium tracking-[-0.006em] text-foreground [font-variant-ligatures:none]">
          {local || "—"}
        </span>
        {domain && <span className="text-foreground/60">{domain}</span>}
      </span>
    )
  return (
    <span className={cn("flex min-w-0 flex-col", className)} title={upn || undefined}>
      <span
        className={cn(
          "truncate tracking-[-0.006em] [font-variant-ligatures:none]",
          size === "sm"
            ? "text-[0.75rem] font-medium text-foreground/[0.88]"
            : "text-[0.8125rem] font-medium text-foreground",
        )}
      >
        {local || "—"}
      </span>
      {domain ? (
        <span className="truncate text-[0.6875rem] leading-tight text-foreground/60">{domain}</span>
      ) : null}
    </span>
  )
}

export function CountChip({ children, className }) {
  return (
    <span
      className={cn(
        "grid min-w-[1.25rem] shrink-0 place-items-center rounded-full px-1.5",
        "bg-badge text-badge-foreground",
        "text-[0.6875rem] font-semibold leading-5 tabular-nums",
        className,
      )}
    >
      {children}
    </span>
  )
}

export function Eyebrow({ children, className }) {
  return (
    <span
      className={cn(
        "text-[0.6875rem] font-semibold uppercase tracking-[0.13em] text-muted-foreground",
        className,
      )}
    >
      {children}
    </span>
  )
}

export function PanelToolbar({ children, className }) {
  return <div className={cn("flex flex-wrap items-center gap-2", className)}>{children}</div>
}

export function FilterSegment({ value, onChange, options, ariaLabel }) {
  return (
    <div
      role="group"
      aria-label={ariaLabel}
      className="flex shrink-0 gap-0.5 rounded-lg bg-muted/60 p-0.5 dark:bg-white/[0.04]"
    >
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          onClick={() => onChange(o.value)}
          aria-pressed={value === o.value}
          className={cn(
            "inline-flex items-center gap-1 rounded-md px-2 py-1 text-[0.75rem] font-medium transition-colors",
            "[@media(pointer:coarse)]:min-h-9 [@media(pointer:coarse)]:px-2.5",
            value === o.value
              ? "bg-card text-foreground shadow-sm"
              : "text-muted-foreground hover:text-foreground",
          )}
        >
          {o.label}
          {o.count > 0 && (
            <span
              className={cn(
                "tabular-nums",
                value === o.value ? "text-muted-foreground" : "text-muted-foreground/60",
              )}
            >
              {o.count}
            </span>
          )}
        </button>
      ))}
    </div>
  )
}

export function Pagination({ page, pageCount, from, to, filtered, total, onPage, labels }) {
  if (pageCount <= 1 && filtered === total) return null
  return (
    <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border/60 px-4 py-2.5">
      <span className="text-[0.75rem] tabular-nums text-muted-foreground">
        {filtered === 0 ? labels.none : `${from}–${to} / ${filtered}`}
        {filtered !== total && (
          <span className="text-muted-foreground/60"> {labels.ofTotal.replace("{n}", total)}</span>
        )}
      </span>
      {pageCount > 1 && (
        <span className="flex items-center gap-1">
          <PageButton onClick={() => onPage(page - 1)} disabled={page <= 1} label={labels.prev}>
            ‹
          </PageButton>
          <span className="px-1 text-[0.75rem] tabular-nums text-muted-foreground">
            {page} / {pageCount}
          </span>
          <PageButton
            onClick={() => onPage(page + 1)}
            disabled={page >= pageCount}
            label={labels.next}
          >
            ›
          </PageButton>
        </span>
      )}
    </div>
  )
}

function PageButton({ onClick, disabled, label, children }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={label}
      className={cn(
        "grid size-7 place-items-center rounded-md text-[0.875rem] leading-none transition-colors",
        "[@media(pointer:coarse)]:size-9",
        disabled
          ? "cursor-default text-muted-foreground/30"
          : "text-muted-foreground hover:bg-foreground/[0.06] hover:text-foreground",
      )}
    >
      {children}
    </button>
  )
}

export function SearchInput({ value, onChange, placeholder, className }) {
  return (
    <SearchField
      value={value}
      onChange={onChange}
      placeholder={placeholder}
      className={cn("flex-1 @[560px]/security:max-w-64", className)}
    />
  )
}
