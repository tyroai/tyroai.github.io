import { cn } from "@/lib/utils"

const BASE =
  "inline-flex shrink-0 select-none items-center justify-center gap-1.5 whitespace-nowrap rounded-full font-medium outline-none transition-[background-color,color,transform] duration-150 active:scale-[0.97] focus-visible:ring-2 focus-visible:ring-brand/40 focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:pointer-events-none disabled:opacity-50 aria-busy:cursor-progress motion-reduce:transition-none [&_svg]:shrink-0 [&_svg]:size-[1.125rem]"
const TONE = {
  prominent: "bg-primary font-semibold text-primary-foreground shadow-sm hover:opacity-90",
  soft: "bg-muted text-foreground hover:bg-accent",
  outline: "border border-border bg-card text-foreground hover:bg-accent/60",
  plain: "text-muted-foreground hover:bg-accent/60 hover:text-foreground",
}
const SIZE = {
  page: "h-11 px-4 text-[0.9375rem]",
  toolbar: "h-9 px-3.5 text-[0.8125rem] pointer-coarse:h-11",
  inline: "h-8 px-3 text-[0.75rem] pointer-coarse:h-11",
}

/** OneNote yüzeyinin düğmesi (tyroAI'ın `ActionButton`unun yerel karşılığı): ton + boy + yalnız simge. */
export const actionButtonClass = ({ tone = "soft", size = "toolbar", iconOnly = false, className } = {}) =>
  cn(BASE, TONE[tone], SIZE[size], iconOnly && "aspect-square px-0", className)
