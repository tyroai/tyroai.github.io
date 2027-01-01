import { useRef } from "react"
import { motion } from "motion/react"
import { HugeiconsIcon } from "@hugeicons/react"
import ArrowRight01Icon from "@hugeicons/core-free-icons/ArrowRight01Icon"
import ViewIcon from "@hugeicons/core-free-icons/ViewIcon"
import SquareLock01Icon from "@hugeicons/core-free-icons/SquareLock01Icon"
import { Diamond02Icon as AnimatedDiamondIcon } from "@/components/ui/diamond-02"
import { EyeIcon as AnimatedEyeIcon } from "@/components/ui/eye"
import { FavouriteIcon as AnimatedFavouriteIcon } from "@/components/ui/favourite"
import { useLocale } from "@/hooks/useLocale"
import { cn } from "@/lib/utils"
import { IconOrLogo } from "@/components/common/IconOrLogo"

export function LauncherCard({
  iconName,
  logo,
  title,
  brand = null,
  subtitle,
  onClick,
  locked = false,
  onRequest,
  request = null,
  onShowRequest,
  index = 0,
  accent = "brand",
  onContextMenu,
  favorite = false,
  onToggleFavorite,
}) {
  const { t } = useLocale()
  const pending = Boolean(request)
  const askRef = useRef(null)
  const eyeRef = useRef(null)
  const heartRef = useRef(null)
  const accentClass =
    accent === "brand"
      ? "bg-gradient-to-br from-brand-from via-brand-via to-brand-to text-brand-on-ramp"
      : accent === "business"
        ? "bg-brand-fill-deep"
        : accent === "ai"
          ? "bg-brand-soft text-brand-on-soft"
          : ""
  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.32, delay: index * 0.04, ease: [0.22, 1, 0.36, 1] }}
      whileHover={{ y: -2 }}
      className="group relative h-full"
    >
      <button
        type="button"
        onClick={locked ? undefined : onClick}
        onContextMenu={locked ? undefined : onContextMenu}
        aria-disabled={locked || undefined}
        className={cn(
          "flex h-full w-full items-center gap-4 rounded-2xl border border-border bg-card p-4 text-left sm:p-5 @max-[34rem]/launcher:gap-3 @max-[34rem]/launcher:p-3",
          !locked && onToggleFavorite && "max-md:pr-11",
          "transition duration-200",
          locked
            ? "cursor-default border-dashed opacity-[0.72] @max-[34rem]/launcher:pe-36"
            : "hover:border-brand/40 hover:shadow-lg",
        )}
      >
        <div
          className={cn(
            "grid size-12 shrink-0 place-items-center self-start overflow-hidden rounded-xl text-white shadow-sm sm:size-14 sm:self-center sm:rounded-2xl @max-[34rem]/launcher:size-10 @max-[34rem]/launcher:self-center",
            accentClass,
          )}
        >
          <IconOrLogo iconName={iconName} logo={logo} className="size-5 sm:size-6" />
        </div>
        <div className="flex min-w-0 flex-1 flex-col gap-0.5">
          {
}
          {brand && (
            <span className="text-[0.6875rem] font-semibold leading-none tracking-[0.12em] text-muted-foreground">
              {brand}
            </span>
          )}
          <h3
            className={cn(
              "truncate font-semibold leading-tight",
              brand ? "text-base sm:text-[1.0625rem]" : "text-sm sm:text-base",
            )}
          >
            {title}
          </h3>
          <p className="text-xs leading-snug text-muted-foreground line-clamp-2 @max-[34rem]/launcher:line-clamp-1">
            {subtitle}
          </p>
          {
}
          {locked && (
            <span
              className={cn(
                "mt-1.5 inline-flex w-fit items-center gap-1 rounded-md px-1.5 py-0.5 text-[0.6875rem] font-medium",
                pending
                  ? "bg-amber-500/12 text-amber-700 dark:text-amber-400"
                  : "bg-foreground/[0.06] text-foreground/[0.55]",
              )}
            >
              {
}
              <HugeiconsIcon
                icon={pending ? ViewIcon : SquareLock01Icon}
                className="size-3"
                strokeWidth={2}
              />
              {pending ? t("lock.reviewing") : t("lock.badge")}
            </span>
          )}
        </div>
        {
}
        {!locked && (
          <HugeiconsIcon
            icon={ArrowRight01Icon}
            className="size-4 shrink-0 text-muted-foreground/40 transition group-hover:translate-x-0.5 group-hover:text-brand"
          />
        )}
      </button>
      {
}
      {locked && (
        <div
          className={cn(
            "pointer-events-none absolute inset-0 z-10 grid place-items-center rounded-2xl p-3",
            "bg-card/60 backdrop-blur-[3px] dark:bg-card/65",
            "opacity-0 transition-opacity duration-200",
            "group-hover:opacity-100 group-focus-within:opacity-100",
            "[@media(pointer:coarse)]:opacity-100 [@media(pointer:coarse)]:bg-card/45",
            "[@media(pointer:coarse)]:backdrop-blur-[1.5px]",
            "@max-[34rem]/launcher:justify-items-end @max-[34rem]/launcher:bg-transparent",
            "@max-[34rem]/launcher:backdrop-blur-none @max-[34rem]/launcher:[@media(pointer:coarse)]:bg-transparent",
            "@max-[34rem]/launcher:[@media(pointer:coarse)]:backdrop-blur-none",
          )}
        >
          {pending ? (
            <button
              type="button"
              onClick={onShowRequest}
              onMouseEnter={() => eyeRef.current?.startAnimation?.()}
              onMouseLeave={() => eyeRef.current?.stopAnimation?.()}
              className={cn(
                "pointer-events-auto inline-flex max-w-full items-center gap-1.5 rounded-full pointer-coarse:min-h-11",
                "border border-amber-500/35 bg-amber-500/[0.14] px-3 py-1.5",
                "text-[0.75rem] font-medium text-amber-700 dark:text-amber-300",
                "shadow-sm transition hover:bg-amber-500/25",
                "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
              )}
            >
              <AnimatedEyeIcon ref={eyeRef} size={15} className="shrink-0" aria-hidden="true" />
              <span className="min-w-0 truncate">{t("lock.reviewing")}</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={onRequest}
              onMouseEnter={() => askRef.current?.startAnimation?.()}
              onMouseLeave={() => askRef.current?.stopAnimation?.()}
              className={cn(
                "pointer-events-auto inline-flex max-w-full items-center gap-1.5 rounded-full pointer-coarse:min-h-11",
                "bg-brand-fill-deep px-3 py-1.5 text-[0.75rem] font-medium text-white",
                "shadow-sm transition hover:brightness-110",
                "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
              )}
            >
              <AnimatedDiamondIcon ref={askRef} size={15} className="shrink-0" aria-hidden="true" />
              <span className="min-w-0 truncate">{t("lock.requestCta")}</span>
            </button>
          )}
        </div>
      )}
      {!locked && onToggleFavorite && (
        <motion.button
          type="button"
          onClick={onToggleFavorite}
          onMouseEnter={() => heartRef.current?.startAnimation?.()}
          onMouseLeave={() => heartRef.current?.stopAnimation?.()}
          whileTap={{ scale: 0.82 }}
          aria-pressed={favorite}
          aria-label={favorite ? t("favorites.remove") : t("favorites.add")}
          title={favorite ? t("favorites.remove") : t("favorites.add")}
          className={cn(
            "absolute right-2 top-2 z-10 grid size-7 place-items-center rounded-full",
            "transition hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
            favorite
              ? "text-brand"
              : "text-muted-foreground/50 hover:text-brand md:opacity-0 md:group-hover:opacity-100 md:focus-visible:opacity-100",
          )}
        >
          {
}
          <AnimatedFavouriteIcon
            ref={heartRef}
            size={15}
            className={cn("shrink-0", favorite && "[&_path]:fill-current")}
            aria-hidden="true"
          />
        </motion.button>
      )}
    </motion.div>
  )
}
