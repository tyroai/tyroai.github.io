import { useEffect, useState } from "react"
import { motion, useReducedMotion } from "motion/react"
import { InlineLoader } from "generative-loaders"
import { HugeiconsIcon } from "@hugeicons/react"
import ArrowDown01Icon from "@hugeicons/core-free-icons/ArrowDown01Icon"
import Tick02Icon from "@hugeicons/core-free-icons/Tick02Icon"
import { useLocale } from "@/hooks/useLocale"
import { cn } from "@/lib/utils"


function useElapsed(startedAt) {
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    if (!startedAt) return
    const id = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(id)
  }, [startedAt])
  if (!startedAt) return 0
  return Math.max(0, Math.floor((now - startedAt) / 1000))
}

const COUNTER_AFTER_S = 3
const MAX_VISIBLE_STEPS = 3

const STAGES = [
  { at: 0, key: "chat.activity.delivering" },
  { at: 3, key: "chat.activity.processing" },
  { at: 8, key: "chat.activity.composing" },
  { at: 16, key: "chat.activity.finalizing" },
  { at: 28, key: "chat.activity.almost" },
  { at: 50, key: "chat.activity.long" },
]

function stagesUpTo(elapsed, t) {
  const passed = STAGES.filter((s) => elapsed >= s.at)
  return (passed.length ? passed : [STAGES[0]]).map((s) => t(s.key))
}

function Trace({ children }) {
  return (
    <div
      className={cn(
        "relative ml-[0.5625rem] flex flex-col gap-0.5 pl-3.5",
        "before:absolute before:top-0 before:bottom-1 before:left-0 before:w-px before:bg-border",
      )}
    >
      {children}
    </div>
  )
}

function DoneStep({ text, index = 0, animate = true }) {
  return (
    <div
      className={cn(
        "flex min-h-6 items-center gap-2 rounded-md px-1.5 text-[0.71875rem] leading-none",
        "text-muted-foreground/80",
        animate && "agent-row",
      )}
      style={animate ? { animationDelay: `${Math.min(index, 4) * 80}ms` } : undefined}
    >
      <HugeiconsIcon
        icon={Tick02Icon}
        className="size-3 shrink-0 text-brand-via/70"
        strokeWidth={2.6}
      />
      <span className="min-w-0 truncate">{text}</span>
    </div>
  )
}

function useTrace(activity, elapsed, t) {
  const steps = activity?.steps ?? []
  const received = Boolean(activity?.received)
  const observed = [...(received ? [t("chat.activity.received")] : []), ...steps]
  const clock = stagesUpTo(elapsed, t)

  const current =
    activity?.running || (observed.length ? observed[observed.length - 1] : clock[clock.length - 1])

  const clockRows = observed.length ? clock : clock.slice(0, -1)

  return {
    done: [...clockRows, ...observed.slice(0, -1)].slice(-MAX_VISIBLE_STEPS),
    current,
  }
}

export function AgentActivity({ activity }) {
  const { t } = useLocale()
  const reduceMotion = useReducedMotion()
  const elapsed = useElapsed(activity?.startedAt)
  const { done, current } = useTrace(activity, elapsed, t)
  const showTimer = true

  const [manual, setManual] = useState(null)
  const hasTrace = done.length > 0
  const expanded = hasTrace && (manual ?? true)

  return (
    <div
      role="status"
      aria-live="polite"
      aria-label={t("chat.activity.label")}
      className="flex min-w-0 flex-col gap-1 py-0.5"
    >
      {
}
      <div className="flex h-5 items-center gap-2">
        {
}
        <span className="grid size-5 shrink-0 place-items-center">
          <InlineLoader variant="fold" size={20} speed={0.75} color="var(--brand-text)" />
        </span>

        {
}
        <motion.span
          key={current}
          initial={reduceMotion ? false : { opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.18 }}
          className={cn(
            "min-w-0 truncate text-[0.78125rem] font-medium leading-none @max-3xl/chat:text-[0.75rem]",
            reduceMotion ? "text-foreground/80" : "agent-shimmer",
          )}
        >
          {current}
        </motion.span>

        {
}
        {showTimer && (
          <span
            aria-hidden={elapsed < COUNTER_AFTER_S}
            className={cn(
              "shrink-0 text-[0.6875rem] leading-none tabular-nums text-muted-foreground/60 transition-opacity",
              elapsed < COUNTER_AFTER_S && "opacity-0",
            )}
          >
            {Math.max(elapsed, COUNTER_AFTER_S)}s
          </span>
        )}

        {hasTrace && (
          <button
            type="button"
            onClick={() => setManual((v) => !(v ?? true))}
            aria-expanded={expanded}
            aria-label={t("chat.activity.steps").replace("{count}", String(done.length))}
            className={cn(
              "-mr-1 grid size-5 shrink-0 place-items-center rounded-md",
              "text-muted-foreground/70 transition hover:bg-accent/50 hover:text-foreground",
            )}
          >
            <HugeiconsIcon
              icon={ArrowDown01Icon}
              className={cn("size-3 transition-transform duration-300", expanded && "rotate-180")}
              strokeWidth={2.4}
            />
          </button>
        )}
      </div>

      {expanded && (
        <Trace>
          {done.map((text, i) => (
            <DoneStep key={`${i}-${text}`} text={text} index={i} animate={!reduceMotion} />
          ))}
        </Trace>
      )}
    </div>
  )
}

export function AgentActivitySummary({ steps }) {
  const { t } = useLocale()
  const reduceMotion = useReducedMotion()
  const [open, setOpen] = useState(false)
  if (!steps?.length) return null

  return (
    <div className="flex min-w-0 flex-col gap-1">
      {
}
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        className={cn(
          "-ml-1.5 flex h-6 w-fit items-center gap-1.5 rounded-md px-1.5",
          "text-[0.6875rem] font-medium text-muted-foreground/70 transition",
          "hover:bg-accent/50 hover:text-foreground",
        )}
      >
        <HugeiconsIcon
          icon={Tick02Icon}
          className="size-3 shrink-0 text-brand-via/70"
          strokeWidth={2.6}
        />
        <span className="truncate">
          {t("chat.activity.steps").replace("{count}", String(steps.length))}
        </span>
        <HugeiconsIcon
          icon={ArrowDown01Icon}
          className={cn("size-3 shrink-0 transition-transform duration-300", open && "rotate-180")}
          strokeWidth={2.4}
        />
      </button>

      {open && (
        <Trace>
          {steps.map((text, i) => (
            <DoneStep key={`${i}-${text}`} text={text} index={i} animate={!reduceMotion} />
          ))}
        </Trace>
      )}
    </div>
  )
}
