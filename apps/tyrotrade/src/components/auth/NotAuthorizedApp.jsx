import { HugeiconsIcon } from "@hugeicons/react"
import SquareLock02Icon from "@hugeicons/core-free-icons/SquareLock02Icon"
import Logout01Icon from "@hugeicons/core-free-icons/Logout01Icon"
import Refresh01Icon from "@hugeicons/core-free-icons/Refresh01Icon"
import { motion, useReducedMotion } from "motion/react"
import { TyroLogo } from "@/components/brand/TyroLogo"
import { useAccess } from "@/hooks/useAccess"
import { useSignOut } from "@/hooks/useSignOut"
import { useLocale } from "@/hooks/useLocale"

export function NotAuthorizedApp({ failed = false, error = null, onRetry }) {
  const { t } = useLocale()
  const profile = useAccess()
  const signOut = useSignOut()
  const reduceMotion = useReducedMotion()

  return (
    <div className="flex min-h-[100dvh] items-center justify-center overflow-auto bg-background p-4 sm:p-8">
      <motion.div
        initial={reduceMotion ? false : { opacity: 0, y: 14, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ type: "spring", stiffness: 300, damping: 26 }}
        className="w-full max-w-[28.75rem] rounded-2xl border border-border bg-card p-6 shadow-xl ring-1 ring-brand/10 sm:p-8"
      >
        <div className="flex items-center gap-3">
          <TyroLogo size={28} className="size-7 shrink-0" />
          <div className="ml-auto grid size-11 place-items-center rounded-xl bg-gradient-to-br from-brand-from via-brand-via to-brand-to text-white shadow-md">
            <HugeiconsIcon icon={SquareLock02Icon} size={22} strokeWidth={2} />
          </div>
        </div>

        <h1 className="mt-5 text-lg font-semibold leading-tight">
          {t(failed ? "access.app.failedTitle" : "access.app.title")}
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
          {t(failed ? "access.app.failedBody" : "access.app.body")}
        </p>

        {
}
        <div className="mt-4 rounded-lg bg-foreground/[0.04] px-3 py-2.5">
          <p className="text-[0.6875rem] uppercase tracking-wide text-muted-foreground">
            {t("access.my.session")}
          </p>
          <p className="mt-0.5 break-all font-mono text-[0.75rem] text-foreground">
            {profile.identity || "—"}
          </p>
        </div>

        <p className="mt-3 text-[0.75rem] leading-relaxed text-muted-foreground">
          {t(failed ? "access.app.failedHint" : "access.app.hint")}
        </p>

        {failed && error?.message ? (
          <details className="mt-3 text-[0.6875rem] text-muted-foreground">
            <summary className="cursor-pointer select-none">{t("access.app.technical")}</summary>
            <p className="mt-1.5 max-h-32 overflow-auto break-all font-mono">{error.message}</p>
          </details>
        ) : null}

        <div className="mt-6 flex flex-wrap justify-end gap-2">
          {failed && onRetry ? (
            <button
              type="button"
              onClick={onRetry}
              className="inline-flex h-9 items-center gap-2 rounded-lg border border-border bg-background px-4 text-sm font-semibold text-foreground shadow-sm outline-none transition hover:bg-foreground/[0.04] focus-visible:ring-2 focus-visible:ring-brand-via/40 active:scale-[0.98]"
            >
              <HugeiconsIcon icon={Refresh01Icon} size={16} strokeWidth={2} />
              {t("access.app.retry")}
            </button>
          ) : null}
          <button
            type="button"
            onClick={signOut}
            className="inline-flex h-9 items-center gap-2 rounded-lg bg-brand-deep px-4 text-sm font-semibold text-white shadow-sm outline-none transition hover:brightness-110 focus-visible:ring-2 focus-visible:ring-brand-via/40 active:scale-[0.98]"
          >
            <HugeiconsIcon icon={Logout01Icon} size={16} strokeWidth={2} />
            {t("access.app.signout")}
          </button>
        </div>
      </motion.div>
    </div>
  )
}
