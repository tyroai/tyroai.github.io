import { useEffect, useLayoutEffect, useRef, useState } from "react"
import { AnimatePresence, MotionConfig, motion, useReducedMotion } from "motion/react"
import { HugeiconsIcon } from "@hugeicons/react"
import Tick02Icon from "@hugeicons/core-free-icons/Tick02Icon"
import { cn } from "@/lib/utils"

const SPRING = { type: "spring", stiffness: 400, damping: 35, mass: 1 }
const FADE = { initial: { opacity: 0, filter: "blur(4px)" }, animate: { opacity: 1, filter: "blur(0px)" }, exit: { opacity: 0, filter: "blur(4px)" } }

export function InlineAction({
  icon,
  label,
  busyLabel,
  doneLabel,
  onAction,
  busy = false,
  iconOnly = false,
  className,
}) {
  const [status, setStatus] = useState("idle")
  const reduce = useReducedMotion()
  const sizer = useRef(null)
  const button = useRef(null)
  const [size, setSize] = useState(null)
  const shown = status === "idle" && busy ? "loading" : status

  useLayoutEffect(() => {
    const el = sizer.current
    const btn = button.current
    if (!el || !btn) return undefined
    const read = () => setSize((p) => {
      const h = Math.round(btn.getBoundingClientRect().height)
      const w = iconOnly ? h : Math.ceil(el.getBoundingClientRect().width)
      return p && p.w === w && p.h === h ? p : { w, h }
    })
    const ro = new ResizeObserver(read)
    ro.observe(el)
    return () => ro.disconnect()
  }, [label, iconOnly])

  useEffect(() => {
    if (status !== "success") return undefined
    const id = setTimeout(() => setStatus("idle"), 2000)
    return () => clearTimeout(id)
  }, [status])

  async function trigger() {
    if (status !== "idle" || busy) return
    setStatus("loading")
    try {
      const ok = await onAction()
      setStatus(ok === false ? "idle" : "success")
    } catch {
      setStatus("idle")
    }
  }

  const aria = shown === "loading" ? busyLabel : shown === "success" ? doneLabel : label
  const width = size ? (shown === "success" ? size.h : size.w) : undefined

  return (
    <MotionConfig transition={SPRING} reducedMotion="user">
      {
}
      <span className={cn("inline-flex shrink-0 justify-end", className)} style={size ? { width: size.w } : undefined}>
        {
}
        <button
          ref={button}
          type="button"
          onClick={trigger}
          aria-label={aria}
          title={aria}
          aria-busy={shown === "loading" || undefined}
          aria-disabled={shown !== "idle" || undefined}
          style={width ? { width } : undefined}
          className={cn(
            "relative flex h-control shrink-0 items-center justify-center overflow-hidden rounded-full outline-none transition-[width,background-color] duration-[420ms] ease-[cubic-bezier(0.34,1.32,0.64,1)] focus-visible:ring-2 focus-visible:ring-brand/40 motion-reduce:transition-none",
            iconOnly ? "text-muted-foreground" : "bg-muted text-foreground",
            shown === "idle" && (iconOnly ? "hover:bg-accent/60 hover:text-foreground" : "hover:bg-accent"),
            shown !== "idle" && "cursor-default",
            shown === "loading" && "cursor-progress",
            iconOnly && "aspect-square",
          )}
        >
          { }
          <span ref={sizer} aria-hidden="true" className="invisible absolute left-0 top-0 flex items-center gap-1.5 whitespace-nowrap px-3.5 text-callout">
            {icon && <HugeiconsIcon icon={icon} className="size-4 shrink-0" strokeWidth={1.9} />}
            {!iconOnly && label}
          </span>
          <AnimatePresence mode="popLayout" initial={false}>
            {shown === "idle" && (
              <motion.span key="idle" {...FADE} className={cn("flex items-center gap-1.5 whitespace-nowrap text-callout", !iconOnly && "px-3.5")}>
                {icon && <HugeiconsIcon icon={icon} className="size-4 shrink-0" strokeWidth={1.9} aria-hidden="true" />}
                {!iconOnly && label}
              </motion.span>
            )}
            { }
            {shown === "loading" && iconOnly && (
              <motion.span key="loading" {...FADE} aria-hidden="true" className="flex">
                <HugeiconsIcon
                  icon={icon}
                  className="size-4 animate-spin opacity-70 motion-reduce:animate-none"
                  strokeWidth={1.9}
                />
              </motion.span>
            )}
            {shown === "loading" && !iconOnly && (
              <motion.span key="loading" {...FADE} aria-hidden="true" className="block w-full px-3">
                <span className="relative block h-1.5 w-full rounded-full bg-foreground/15">
                  {reduce ? (
                    <span className="absolute inset-y-0 left-[35%] w-[30%] rounded-full bg-foreground/80" />
                  ) : (
                    <motion.span
                      className="absolute inset-y-0 w-[30%] rounded-full bg-foreground/80"
                      initial={{ left: "0%" }}
                      animate={{ left: "70%" }}
                      transition={{ duration: 0.8, repeat: Infinity, repeatType: "reverse", ease: "easeInOut" }}
                    />
                  )}
                </span>
              </motion.span>
            )}
            {shown === "success" && (
              <motion.span
                key="success"
                {...FADE}
                aria-hidden="true"
                className="absolute inset-0 grid place-items-center overflow-hidden rounded-full bg-foreground text-background"
              >
                {!reduce && (
                  <motion.span
                    initial={{ x: "-100%" }}
                    animate={{ x: "100%" }}
                    transition={{ duration: 0.7, delay: 0.1, ease: "easeOut" }}
                    className="absolute inset-0 -skew-x-[40deg] bg-gradient-to-r from-transparent via-background/45 to-transparent"
                  />
                )}
                <HugeiconsIcon icon={Tick02Icon} className="relative size-5" strokeWidth={2.4} />
              </motion.span>
            )}
          </AnimatePresence>
        </button>
      </span>
    </MotionConfig>
  )
}
