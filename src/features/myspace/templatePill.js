import { cn } from "@/lib/utils"

export function pillClass(filled) {
  return cn(
    "inline-flex items-baseline gap-1 rounded-lg px-1.5 align-baseline font-medium leading-6 outline-none transition",
    "text-[color-mix(in_oklch,var(--brand-via)_72%,var(--foreground))] focus-visible:ring-2 focus-visible:ring-brand/30",
    "data-[state=open]:bg-brand/[0.18]",
    filled
      ? "bg-brand/[0.10] hover:bg-brand/[0.16]"
      : "border border-dashed border-brand/45 bg-brand/[0.04] hover:bg-brand/[0.10]",
  )
}
