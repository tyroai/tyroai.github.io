import { lazy, Suspense, useState } from "react"
import { motion } from "motion/react"
import { HugeiconsIcon } from "@hugeicons/react"
import Alert02Icon from "@hugeicons/core-free-icons/Alert02Icon"
import Copy01Icon from "@hugeicons/core-free-icons/Copy01Icon"
import Tick02Icon from "@hugeicons/core-free-icons/Tick02Icon"
import { cn } from "@/lib/utils"
import { ArcSpinner } from "./ArcSpinner"
import {
  TOAST_BUTTON_GHOST,
  TOAST_GLYPH_BOX,
  TOAST_GLYPH_GLOW,
  TOAST_GLYPH_WRAP,
  TOAST_SURFACE,
} from "./toastSurface"


const ThinkingOrb = lazy(() =>
  import("thinking-orbs").then((m) => ({ default: m.ThinkingOrb })),
)

const MascotOrb = lazy(() => import("@/components/brand/mascot/MascotOrb"))

function Spinner({ label }) {
  return (
    <span role="progressbar" aria-label={label} className="grid place-items-center">
      <Suspense fallback={<ArcSpinner />}>
        <ThinkingOrb state="solving" size={64} speed={1.15} theme="dark" aria-hidden="true" />
      </Suspense>
    </span>
  )
}

function Glyph({ state, label }) {
  return (
    <div className={TOAST_GLYPH_WRAP}>
      { }
      <span
        aria-hidden="true"
        className={cn(
          TOAST_GLYPH_GLOW,
          state === "error" ? "bg-destructive/25" : "bg-[var(--badge)]/20",
        )}
      />
      <span
        className={cn(
          TOAST_GLYPH_BOX,
          state === "error" ? "text-destructive" : "text-[var(--badge)]",
        )}
      >
        {state === "loading" ? (
          <Spinner label={label} />
        ) : state === "success" ? (
          <Suspense fallback={<ArcSpinner />}>
            <MascotOrb
              decorative
              paletteId={
                typeof document === "undefined"
                  ? undefined
                  : document.documentElement.dataset.palette
              }
              state="thumbs-up"
              size={52}
              followPointer={false}
              decorative
            />
          </Suspense>
        ) : (
          <motion.span
            key={state}
            initial={{ scale: 0.5, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ type: "spring", stiffness: 420, damping: 18 }}
            className="grid place-items-center"
          >
            <HugeiconsIcon icon={Alert02Icon} className="size-8" strokeWidth={2} />
          </motion.span>
        )}
      </span>
    </div>
  )
}

async function writeClipboard(text) {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text)
      return true
    }
  } catch {
  }
  try {
    const ta = document.createElement("textarea")
    ta.value = text
    ta.setAttribute("readonly", "")
    ta.style.position = "fixed"
    ta.style.opacity = "0"
    document.body.appendChild(ta)
    ta.select()
    const ok = document.execCommand("copy")
    ta.remove()
    return ok
  } catch {
    return false
  }
}

function CopyErrorButton({ text, label, copiedLabel }) {
  const [copied, setCopied] = useState(false)
  return (
    <button
      type="button"
      aria-label={copied ? copiedLabel : label}
      onClick={async () => {
        if (await writeClipboard(text)) {
          setCopied(true)
          setTimeout(() => setCopied(false), 2000)
        }
      }}
      className={cn(TOAST_BUTTON_GHOST, "gap-1.5 px-3")}
    >
      <HugeiconsIcon icon={copied ? Tick02Icon : Copy01Icon} className="size-3.5" strokeWidth={2} />
      <span aria-live="polite">{copied ? copiedLabel : label}</span>
    </button>
  )
}

export function DataRefreshToast({
  state = "loading",
  title,
  detail = "",
  current = 0,
  total = 0,
  fraction,
  action,
  explain,
  copy,
}) {
  const ratio = fraction != null ? fraction : total > 0 ? current / total : 0
  const pct = Math.min(100, Math.max(0, Math.round(ratio * 100)))
  const showBar = state === "loading" && total > 0
  const explained = state === "error" && explain?.headline

  return (
    <div className={TOAST_SURFACE}>
      <Glyph state={state} label={title} />

      <div className="min-w-0 flex-1">
        <div className="flex items-baseline justify-between gap-3">
          <p className="truncate text-[0.9375rem] font-semibold tracking-tight text-white">{title}</p>
          {showBar && (
            <span className="shrink-0 text-[0.78125rem] font-semibold tabular-nums text-white/45">
              {current}
              <span className="text-white/25">/{total}</span>
            </span>
          )}
        </div>

        {explained && (
          <div className="mt-1 space-y-1">
            <p className="text-[0.8125rem] font-medium leading-snug text-white/90 [overflow-wrap:anywhere]">
              {explain.headline}
            </p>
            {explain.action && (
              <p className="text-[0.78125rem] leading-snug text-white/65 [overflow-wrap:anywhere]">
                {explain.action}
              </p>
            )}
          </div>
        )}

        {
}
        {explained && detail && (
          <details className="mt-1.5">
            <summary className="cursor-pointer list-none text-[0.71875rem] font-medium text-white/45 transition-colors hover:text-white/75 [&::-webkit-details-marker]:hidden">
              <span className="inline-block transition-transform [details[open]>summary_&]:rotate-90">›</span>{" "}
              {explain.detailsLabel}
            </summary>
            <p className="mt-1 text-[0.71875rem] leading-relaxed text-destructive/90 [overflow-wrap:anywhere] select-text">
              {detail}
            </p>
          </details>
        )}

        {detail && !explained && (
          <p
            className={cn(
              "mt-1 text-[0.78125rem]",
              state === "error"
                ? "text-destructive/90 [overflow-wrap:anywhere] select-text"
                : "text-white/60 [overflow-wrap:anywhere]",
            )}
          >
            {detail}
          </p>
        )}

        {
}
        {state === "error" && (action || copy) && (
          <div className="mt-2.5 flex items-center gap-2">
            {action && (
              <button type="button" onClick={action.onClick} className={TOAST_BUTTON_GHOST}>
                {action.label}
              </button>
            )}
            {copy && <CopyErrorButton {...copy} />}
          </div>
        )}

        {showBar && (
          <div
            aria-hidden="true"
            className="relative mt-3 h-[0.3125rem] overflow-hidden rounded-full bg-white/10"
          >
            <motion.div
              className="relative h-full rounded-full bg-[var(--badge)]"
              initial={{ width: 0 }}
              animate={{ width: `${pct}%` }}
              transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
            >
              {
}
              <motion.span
                aria-hidden="true"
                className="absolute inset-y-0 w-1/3 bg-gradient-to-r from-transparent via-white/60 to-transparent"
                animate={{ x: ["-100%", "300%"] }}
                transition={{ duration: 1.4, ease: "easeInOut", repeat: Infinity }}
              />
            </motion.div>
          </div>
        )}
      </div>
    </div>
  )
}
