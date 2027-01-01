import { useRef } from "react"
import { FavouriteIcon as AnimatedFavouriteIcon } from "@/components/ui/favourite"
import { togglePromptFavorite } from "@/features/chat/lib/promptFavorites"
import { useLocale } from "@/hooks/useLocale"
import { cn } from "@/lib/utils"

const RING = "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40"

export function PromptHeart({ promptKey, favorite, className }) {
  const { t } = useLocale()
  const heartRef = useRef(null)
  if (!promptKey) return null
  const label = favorite ? t("favorites.remove") : t("favorites.add")
  return (
    <button
      type="button"
      onClick={(e) => {
        e.stopPropagation()
        togglePromptFavorite(promptKey)
      }}
      onMouseEnter={() => heartRef.current?.startAnimation?.()}
      onMouseLeave={() => heartRef.current?.stopAnimation?.()}
      aria-pressed={favorite}
      aria-label={label}
      title={label}
      className={cn(
        "absolute right-1.5 top-1.5 z-10 grid size-6 place-items-center rounded-full transition hover:bg-accent",
        RING,
        favorite
          ? "text-brand"
          : "text-muted-foreground/45 opacity-0 hover:text-brand focus-visible:opacity-100 [@media(pointer:coarse)]:opacity-100",
        className,
      )}
    >
      {
}
      <AnimatedFavouriteIcon
        ref={heartRef}
        size={13}
        className={cn("shrink-0", favorite && "[&_path]:fill-current")}
      />
    </button>
  )
}
