import { cn } from "@/lib/utils"

export const AMOUNT_HIDE = "peer [&:not(:focus)]:text-transparent"

export function AmountShown({ text, className }) {
  if (!text) return null
  return (
    <span
      aria-hidden="true"
      className={cn(
        "pointer-events-none absolute inset-0 flex items-center justify-end overflow-hidden whitespace-nowrap peer-focus:invisible forced-colors:hidden",
        className,
      )}
    >
      {text}
    </span>
  )
}
