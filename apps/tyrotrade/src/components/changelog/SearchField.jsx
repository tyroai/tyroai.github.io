import { useEffect } from "react"
import { HugeiconsIcon } from "@hugeicons/react"
import Cancel01Icon from "@hugeicons/core-free-icons/Cancel01Icon"
import Search01Icon from "@hugeicons/core-free-icons/Search01Icon"
import { Kbd } from "@/components/ui/kbd"
import { useLocale } from "@/hooks/useLocale"
import { cn } from "@/lib/utils"

/** Odak bir yazı alanındayken "/" yazıdır, kısayol değil. */
const typing = (el) =>
  el instanceof Element &&
  Boolean(el.closest("input, textarea, select, [contenteditable=''], [contenteditable='true']"))

/**
 * Arama kutusu. `/` kutuya atlar — `useHotkey` değil: o koşulsuz `preventDefault` eder, yandaki
 * sohbet rıhtımının bestecisine "/" yazılamazdı. Dolu kutuda Esc temizler ve rıhtıma kaçmaz.
 */
export function SearchField({ query, onQuery, inputRef, className, autoFocus }) {
  const { t } = useLocale()
  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key !== "/" || e.metaKey || e.ctrlKey || e.altKey || typing(e.target)) return
      e.preventDefault()
      inputRef.current?.focus()
      inputRef.current?.select()
    }
    window.addEventListener("keydown", onKeyDown)
    return () => window.removeEventListener("keydown", onKeyDown)
  }, [inputRef])
  return (
    <div className={cn("relative", className)}>
      <HugeiconsIcon
        icon={Search01Icon}
        aria-hidden="true"
        className="pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
        strokeWidth={1.8}
      />
      <input
        ref={inputRef}
        type="search"
        value={query}
        autoFocus={autoFocus}
        onChange={(e) => onQuery(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Escape" && query) {
            e.preventDefault()
            e.stopPropagation()
            onQuery("")
          }
          // Dokunmatikte "Ara" tuşu klavyeyi kapatır: sonuçlar görünsün.
          if (e.key === "Enter" && window.matchMedia?.("(pointer: coarse)").matches)
            e.currentTarget.blur()
        }}
        aria-label={t("whatsNew.searchPlaceholder")}
        aria-keyshortcuts="/"
        placeholder={t("whatsNew.searchPlaceholder")}
        enterKeyHint="search"
        autoComplete="off"
        spellCheck={false}
        // `no-ios-zoom`: dokunmatikte 16 px — Safari küçük yazılı alana odaklanınca yakınlaşır.
        className={cn(
          "no-ios-zoom h-10 w-full rounded-xl border border-transparent bg-foreground/[0.05] ps-9 text-sm outline-none transition [@media(pointer:coarse)]:h-11",
          "placeholder:text-muted-foreground/80 hover:bg-foreground/[0.07]",
          "focus-visible:border-brand/50 focus-visible:bg-card focus-visible:ring-2 focus-visible:ring-brand/20",
          "[&::-webkit-search-cancel-button]:appearance-none",
          query ? "pe-11" : "pe-3 [@media(pointer:fine)]:pe-10",
        )}
      />
      {query ? (
        <button
          type="button"
          onClick={() => {
            onQuery("")
            inputRef.current?.focus()
          }}
          aria-label={t("whatsNew.searchClear")}
          className="absolute end-0.5 top-1/2 grid size-9 -translate-y-1/2 place-items-center rounded-lg text-muted-foreground transition hover:bg-foreground/[0.06] hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40 [@media(pointer:coarse)]:size-11"
        >
          <HugeiconsIcon
            icon={Cancel01Icon}
            aria-hidden="true"
            className="size-4"
            strokeWidth={2}
          />
        </button>
      ) : (
        <Kbd
          aria-hidden="true"
          className="absolute end-3 top-1/2 hidden -translate-y-1/2 border border-border/70 bg-background/70 [@media(pointer:fine)]:inline-flex"
        >
          /
        </Kbd>
      )}
    </div>
  )
}
