import { cn } from "@/lib/utils"

const WIDE_REM = 96
const SIDE_EXTRA = 24

const WIDTH = {
  leave: "sm:max-w-[min(78rem,calc(100vw-3rem))]",
  expense: "sm:max-w-[min(48rem,calc(100vw-2rem))]",
  advance: "sm:max-w-[min(72rem,calc(100vw-3rem))]",
}
const EDGE = "max(0.5rem, 1.5dvh)"

export function requestFrame({ kind, wide, full, minRem = 0 }) {
  const whole = wide && full
  const base = wide ? "46rem" : "38rem"
  const minH = `min(max(${base}, var(--fit, 0px)), 100dvh - 2 * ${EDGE})`
  const style = whole
    ? undefined
    : {
        top: `calc((100dvh - ${minH}) / 2)`,
        translate: "-50% 0",
        minHeight: minH,
        maxHeight: `calc((100dvh + ${minH}) / 2 - ${EDGE})`,
        ...(wide && {
          maxWidth: `min(${Math.max(WIDE_REM, minRem + SIDE_EXTRA)}rem, calc(100vw - 3rem))`,
        }),
      }
  const className = cn(
    "flex max-h-[88dvh] w-[calc(100vw-2rem)] max-w-none flex-col gap-0 overflow-hidden rounded-[1.375rem] p-0 sm:max-h-[88dvh] sm:pb-0",
    wide ? "sm:max-w-[min(96rem,calc(100vw-3rem))]" : (WIDTH[kind] ?? WIDTH.advance),
    whole && "h-[calc(100dvh-1rem)] max-h-none w-[calc(100vw-1rem)] sm:max-h-none sm:max-w-none",
  )
  return { className, style }
}
