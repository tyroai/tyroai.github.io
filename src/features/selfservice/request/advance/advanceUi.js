export const CHIP =
  "inline-flex h-8 max-w-full items-center gap-1.5 rounded-full border border-border bg-background px-3 text-[0.8125rem] font-medium tabular-nums transition hover:border-brand/45 hover:bg-brand/[0.05] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40 pointer-coarse:h-11"

export const TEXT_BUTTON =
  "relative rounded font-semibold text-brand-ink transition hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40 pointer-coarse:after:absolute pointer-coarse:after:-inset-x-2 pointer-coarse:after:-inset-y-3.5"

export const CELL = "relative min-w-0 has-[[data-morph-open]]:z-30"

export const TILE_H = "min-h-[calc(0.75rem+49px)]"

export const TIP_HIT = "relative pointer-coarse:after:absolute pointer-coarse:after:-inset-3"

export const tileAria = (id, err) => ({
  "aria-labelledby": `${id}-label ${id}-value`,
  "aria-invalid": err ? true : undefined,
  "aria-describedby": err ? `${id}-error` : undefined,
})
