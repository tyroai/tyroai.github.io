import { CATALOG } from "@/features/widgets/layout"
import { cn } from "@/lib/utils"
import { headerOf } from "@/features/widgets/registry"

export const TRAY_BTN =
  "relative inline-flex h-9 min-w-9 shrink-0 items-center justify-center gap-1 rounded-xl px-1.5 text-foreground transition-colors hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40 aria-expanded:bg-accent pointer-coarse:after:absolute pointer-coarse:after:-inset-1"

const SHOW_WIDTH = { icon: 40, late: 64, unread: 64 }

export function faceWidth(id, face, chip) {
  const pad = chip && chip !== "standard" ? 12 : 0
  if (SHOW_WIDTH[face?.show]) return SHOW_WIDTH[face.show] + pad
  if (id === "market" && face?.show !== "icon") return 12 + 84 * (face?.codes?.length ?? 1) + pad
  if (id === "weather" && face?.show === "range") return 104 + pad
  return (headerOf(id).width ?? 40) + pad
}

export const panelWidth = (id) =>
  CATALOG[id]?.wide ? "w-[min(34rem,calc(100vw-1.5rem))]" : "w-[min(22.5rem,calc(100vw-1.5rem))]"

export const FLOATING =
  "gap-0 rounded-[1.75rem] bg-transparent p-0 text-foreground shadow-[0_28px_70px_-24px_rgb(15_23_42/0.45)] ring-0 dark:shadow-[0_28px_70px_-20px_rgb(0_0_0/0.8)]"

const STAGE = "w-64 gap-0 rounded-[2.5rem] bg-transparent p-0 text-foreground shadow-none ring-0"

export function panelClass(id) {
  if (id === "radio") return STAGE
  return cn(FLOATING, id === "market" ? "w-[min(24rem,calc(100vw-1.5rem))]" : panelWidth(id))
}

export const GROUP =
  "overflow-hidden rounded-2xl bg-foreground/[0.035] ring-1 ring-foreground/[0.06] divide-y divide-foreground/[0.06]"
export const HEAD = "px-3 pb-1.5 text-[0.75rem] font-medium text-muted-foreground"
export const CTL =
  "grid size-8 shrink-0 place-items-center rounded-full text-muted-foreground transition-colors hover:bg-accent hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40 pointer-coarse:size-11"
