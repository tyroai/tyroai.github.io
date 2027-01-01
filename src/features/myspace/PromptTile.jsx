import { HugeiconsIcon } from "@hugeicons/react"
import { cn } from "@/lib/utils"

function release(e) {
  delete e.currentTarget.dataset.pressed
}

export function PromptTile({ icon, label, onClick, tone = "neutral", className }) {
  const brand = tone === "brand"
  return (
    <button
      type="button"
      onClick={onClick}
      onPointerDown={(e) => {
        if (e.pointerType !== "mouse") e.currentTarget.dataset.pressed = ""
      }}
      onPointerUp={release}
      onPointerCancel={release}
      onPointerLeave={release}
      data-tone={tone}
      className={cn(
        "prompt-tile relative isolate flex min-h-11 w-full min-w-0 items-center rounded-2xl border px-2.5 py-2 text-left text-[0.8125rem] leading-snug",
        "hover:border-[color:var(--tile-wipe-edge)] focus-visible:border-[color:var(--tile-wipe-edge)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/30",
        brand
          ? "border-brand/25 bg-brand/[0.07] font-medium text-foreground"
          : "border-border bg-card text-foreground/80",
        className,
      )}
    >
      <span className="relative z-[1] flex w-full min-w-0 items-center gap-2.5">
        <span
          aria-hidden="true"
          className={cn(
            "grid size-7 shrink-0 place-items-center rounded-xl",
            brand ? "bg-brand/[0.14] text-brand-ink" : "bg-foreground/[0.05] text-foreground/65",
          )}
        >
          <HugeiconsIcon icon={icon} className="size-4" strokeWidth={1.8} />
        </span>
        <span className="block min-w-0 flex-1 [overflow-wrap:anywhere]">{label}</span>
      </span>
      <span
        aria-hidden="true"
        className="prompt-tile-wipe pointer-events-none absolute -inset-px z-[2] flex items-center gap-2.5 rounded-[inherit] px-[calc(0.625rem+1px)] py-[calc(0.5rem+1px)]"
      >
        <span className="grid size-7 shrink-0 place-items-center rounded-xl bg-[color-mix(in_oklab,var(--tile-wipe-fg)_16%,transparent)]">
          <HugeiconsIcon icon={icon} className="size-4" strokeWidth={1.8} />
        </span>
        <span
          data-label={label}
          className="block min-w-0 flex-1 [overflow-wrap:anywhere] before:content-[attr(data-label)]"
        />
      </span>
    </button>
  )
}
