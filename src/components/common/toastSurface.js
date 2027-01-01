import { cn } from "@/lib/utils"

export const TOAST_SURFACE = cn(
  "relative flex w-[min(470px,calc(100vw-2rem))] items-center gap-4 overflow-hidden",
  "rounded-2xl p-4",
  "mb-[env(safe-area-inset-bottom)]",
  "bg-[oklch(0.19_0.02_250/0.92)] backdrop-blur-2xl backdrop-saturate-150",
  "ring-1 ring-white/10",
  "shadow-[0_1px_0_0_rgb(255_255_255/0.10)_inset,0_24px_56px_-16px_rgb(0_0_0/0.55),0_8px_20px_-8px_rgb(0_0_0/0.4)]",
)

export const TOAST_GLYPH_WRAP = "relative size-[4.5rem] shrink-0"
export const TOAST_GLYPH_BOX = cn(
  "relative grid size-[4.5rem] place-items-center rounded-2xl",
  "bg-white/[0.06] ring-1 ring-white/10",
)
export const TOAST_GLYPH_GLOW = "absolute -inset-1 rounded-2xl blur-md"

export const TOAST_BUTTON_PRIMARY = cn(
  "inline-flex items-center justify-center rounded-full bg-white px-4",
  "text-[0.75rem] font-semibold text-[oklch(0.19_0.02_250)] transition",
  "hover:bg-white/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/50",
  "[min-height:max(1.75rem,28px)] pointer-coarse:min-h-11",
)

export const TOAST_BUTTON_GHOST = cn(
  "inline-flex items-center justify-center rounded-full border border-white/20 px-3.5",
  "text-[0.75rem] font-semibold text-white transition",
  "hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/50",
  "[min-height:max(1.75rem,28px)] pointer-coarse:min-h-11",
)

export const TOAST_CLOSE = cn(
  "absolute end-2 top-2 grid size-7 place-items-center rounded-full text-white/55 outline-none",
  "transition-colors hover:bg-white/10 hover:text-white",
  "focus-visible:ring-2 focus-visible:ring-white/50",
  "pointer-coarse:after:absolute pointer-coarse:after:-inset-2",
)
