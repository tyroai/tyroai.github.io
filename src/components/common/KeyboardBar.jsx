import { HugeiconsIcon } from "@hugeicons/react"
import ArrowDown01Icon from "@hugeicons/core-free-icons/ArrowDown01Icon"
import ArrowUp01Icon from "@hugeicons/core-free-icons/ArrowUp01Icon"
import { useLocale } from "@/hooks/useLocale"

const ROUND =
  "grid size-11 place-items-center rounded-full text-foreground/80 transition-colors hover:bg-foreground/[0.05] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40 disabled:text-foreground/25 [&_svg]:size-5"

// Basış odağı yazı alanından çalmasın: odak kaçarsa klavye iner ve yeniden açılır (titreme).
const keep = (e) => e.preventDefault()

/**
 * Klavyenin hemen üstündeki ince şerit (alt çekmece, telefon) — iOS formlarının ↑ ↓ · Bitti
 * çubuğu. Yazarken çekmecenin alt şeridinin (gönder, kamera…) yerine geçer: yazılan alana yer
 * kalır, alandan alana klavyeyi kapatmadan geçilir. `index` · `count`: odaktaki alanın sırası ve
 * gövdedeki alan sayısı (uçta ok kapanır). `onMove(±1)`, `onDone()`: `hooks/useSheetKeyboard`.
 */
export function KeyboardBar({ index, count, onMove, onDone }) {
  const { t } = useLocale()
  return (
    <div
      role="toolbar"
      aria-label={t("sheet.keyboardBar")}
      className="flex shrink-0 items-center justify-between gap-2 border-t border-border/60 px-3 pt-1"
    >
      <div className="flex items-center">
        <button
          type="button"
          aria-label={t("sheet.prevField")}
          disabled={index <= 0}
          onPointerDown={keep}
          onClick={() => onMove(-1)}
          className={ROUND}
        >
          <HugeiconsIcon icon={ArrowUp01Icon} aria-hidden="true" strokeWidth={2} />
        </button>
        <button
          type="button"
          aria-label={t("sheet.nextField")}
          disabled={index < 0 || index >= count - 1}
          onPointerDown={keep}
          onClick={() => onMove(1)}
          className={ROUND}
        >
          <HugeiconsIcon icon={ArrowDown01Icon} aria-hidden="true" strokeWidth={2} />
        </button>
      </div>
      <button
        type="button"
        onPointerDown={keep}
        onClick={onDone}
        className="h-11 rounded-full px-4 text-[0.9375rem] font-semibold text-brand-ink transition-colors hover:bg-foreground/[0.05] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40"
      >
        {t("sheet.doneTyping")}
      </button>
    </div>
  )
}
