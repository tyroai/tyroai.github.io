import { useEffect } from "react"
import { HugeiconsIcon } from "@hugeicons/react"
import Cancel01Icon from "@hugeicons/core-free-icons/Cancel01Icon"
import Search01Icon from "@hugeicons/core-free-icons/Search01Icon"
import { Kbd } from "@/components/ui/kbd"
import { useLocale } from "@/hooks/useLocale"
import { useMediaQuery } from "@/hooks/useMediaQuery"
import { cn } from "@/lib/utils"

/** Odak bir yazı alanındayken "/" yazıdır, kısayol değil. */
const typing = (el) =>
  el instanceof Element &&
  Boolean(el.closest("input, textarea, select, [contenteditable=''], [contenteditable='true']"))

/**
 * Büyük arama kutusu. `/` kutuya atlar — `useHotkey` değil: o kanca `preventDefault`ı koşulsuz
 * çağırır, yanda açık sohbet rıhtımının bestecisine "/" yazılamazdı. Dolu kutuda Esc temizler ve
 * rıhtıma kaçmaz; boşken Esc rıhtımı kapatabilsin diye karışmaz.
 */
export function HelpSearchField({ query, onQuery, inputRef }) {
  const { t } = useLocale()
  // Telefonda örnekli uzun ipucu kesilir; örnekler zaten POPÜLER çiplerinde.
  const wide = useMediaQuery("(min-width: 640px)")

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
    <div className="relative">
      <HugeiconsIcon
        icon={Search01Icon}
        aria-hidden="true"
        className="pointer-events-none absolute start-4 top-1/2 size-[1.125rem] -translate-y-1/2 text-muted-foreground"
        strokeWidth={1.8}
      />
      <input
        ref={inputRef}
        type="search"
        value={query}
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
        aria-label={t("help.search.aria")}
        aria-describedby="help-search-hint"
        aria-keyshortcuts="/"
        placeholder={t(wide ? "help.search.placeholder" : "help.search.aria")}
        enterKeyHint="search"
        autoComplete="off"
        spellCheck={false}
        // `no-ios-zoom`: dokunmatikte 16 px — Safari küçük yazılı alana odaklanınca yakınlaşır.
        className={cn(
          "no-ios-zoom h-12 w-full rounded-2xl border border-transparent bg-foreground/[0.05] ps-11 text-[0.9375rem] outline-none transition @2xl/help:h-14",
          "placeholder:text-muted-foreground/80 hover:bg-foreground/[0.07]",
          "focus-visible:border-brand/50 focus-visible:bg-card focus-visible:ring-2 focus-visible:ring-brand/20",
          "[&::-webkit-search-cancel-button]:appearance-none",
          query ? "pe-12" : "pe-4 [@media(pointer:fine)]:pe-12",
        )}
      />
      <p id="help-search-hint" className="sr-only">
        {t("help.search.hint")}
      </p>
      {query ? (
        <button
          type="button"
          onClick={() => {
            onQuery("")
            inputRef.current?.focus()
          }}
          aria-label={t("help.search.clear")}
          className="absolute end-1 top-1/2 grid size-10 -translate-y-1/2 place-items-center rounded-xl text-muted-foreground transition hover:bg-foreground/[0.06] hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40 [@media(pointer:coarse)]:size-11 @2xl/help:end-2"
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
          className="absolute end-4 top-1/2 hidden -translate-y-1/2 border border-border/70 bg-background/70 [@media(pointer:fine)]:inline-flex"
        >
          /
        </Kbd>
      )}
    </div>
  )
}

/** Boş kutunun altında POPÜLER aramalar: "ne yazsam?" sorusunu tek dokunuşla cevaplar. */
export function PopularChips({ terms, onPick }) {
  const { t, locale } = useLocale()
  return (
    // Grup adı ekran okuyucuya da: "kısayol" düğmesi tek başına ne yaptığını söylemiyor.
    <div
      role="group"
      aria-labelledby="help-popular-label"
      className="flex flex-wrap items-center gap-x-2 gap-y-2"
    >
      <span
        id="help-popular-label"
        lang={locale}
        className="me-1 shrink-0 text-[0.6875rem] font-medium uppercase tracking-[0.08em] text-muted-foreground"
      >
        {t("help.search.popular")}
      </span>
      {terms.map((term) => (
        <button
          key={term}
          type="button"
          onClick={() => onPick(term)}
          className={cn(
            "relative h-8 shrink-0 whitespace-nowrap rounded-full bg-foreground/[0.05] px-3 text-xs text-foreground/85 transition hover:bg-foreground/[0.09] hover:text-foreground",
            "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40",
            "[@media(pointer:coarse)]:h-10 [@media(pointer:coarse)]:min-w-11 [@media(pointer:coarse)]:after:absolute [@media(pointer:coarse)]:after:-inset-1",
          )}
        >
          {term}
        </button>
      ))}
    </div>
  )
}
