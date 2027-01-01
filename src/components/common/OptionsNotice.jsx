import { HugeiconsIcon } from "@hugeicons/react"
import Alert02Icon from "@hugeicons/core-free-icons/Alert02Icon"
import Loading03Icon from "@hugeicons/core-free-icons/Loading03Icon"
import { cn } from "@/lib/utils"

// İskelet satırlarının ad / kod enleri: eşit çubuklar liste gibi değil desen gibi okunur.
const GHOSTS = [
  [58, 14],
  [42, 12],
  [66, 14],
]

/**
 * Seçim listesinin altındaki durum (`ui/morph-select`, `common/SheetSelect`): seçenekler hâlâ
 * geliyorsa iskelet satırlar + "yükleniyor", gelemediyse kısa neden. Kişi yalnız ilk seçeneği
 * görünce listenin bu kadar olduğunu sanmasın. `notice`: `{ kind: "loading" | "failed", text }`.
 */
export function OptionsNotice({ notice, roomy = false }) {
  if (!notice) return null
  const loading = notice.kind === "loading"
  return (
    <div role="status" aria-live="polite">
      {loading &&
        GHOSTS.map(([name, code], i) => (
          <div
            key={i}
            aria-hidden="true"
            className={cn(
              "flex items-center justify-between gap-2 ps-2 pe-2.5",
              roomy ? "min-h-12 px-3" : "min-h-9 pointer-coarse:min-h-11",
            )}
          >
            <span className="ms-skeleton block h-3 rounded" style={{ width: `${name}%` }} />
            <span className="ms-skeleton block h-3 rounded" style={{ width: `${code}%` }} />
          </div>
        ))}
      <p
        className={cn(
          "flex items-center gap-2 pb-2 pt-1.5 text-[0.75rem] text-muted-foreground",
          roomy ? "px-3" : "px-2.5",
        )}
      >
        <HugeiconsIcon
          icon={loading ? Loading03Icon : Alert02Icon}
          aria-hidden="true"
          strokeWidth={1.9}
          className={cn(
            "size-3.5 shrink-0",
            loading ? "animate-spin motion-reduce:animate-none" : "text-warning-ink",
          )}
        />
        {notice.text}
      </p>
    </div>
  )
}
