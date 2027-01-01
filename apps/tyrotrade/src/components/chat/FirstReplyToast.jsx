import { lazy, Suspense } from "react"
import { motion } from "motion/react"
import { TOAST_SURFACE } from "@/components/common/toastSurface"

const ThinkingOrb = lazy(() =>
  import("thinking-orbs").then((m) => ({ default: m.ThinkingOrb })),
)

export function FirstReplyToast({ title, body }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: -28, scale: 0.92 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ type: "spring", stiffness: 420, damping: 26, mass: 0.9 }}
      className={TOAST_SURFACE}
    >
      {
}
      <div className="relative size-[4.5rem] shrink-0">
        <span aria-hidden="true" className="absolute -inset-1 rounded-2xl bg-[var(--badge)]/20 blur-md" />
        <span role="status" aria-label={title} className="relative grid size-full place-items-center">
          <Suspense fallback={null}>
            <ThinkingOrb state="composing" size={64} speed={1.2} theme="dark" aria-hidden="true" />
          </Suspense>
        </span>
      </div>

      <div className="min-w-0 flex-1">
        <p className="text-[0.9375rem] font-semibold tracking-tight text-white">{title}</p>
        <p className="mt-1 text-[0.78125rem] leading-snug text-white/60">{body}</p>
      </div>
    </motion.div>
  )
}
