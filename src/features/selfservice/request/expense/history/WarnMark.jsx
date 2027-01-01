import { cn } from "@/lib/utils"

export function WarnMark({ className }) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        "pointer-events-none absolute -end-0.5 -top-0.5 size-2 rounded-full bg-warning ring-2 ring-card",
        className,
      )}
    />
  )
}
