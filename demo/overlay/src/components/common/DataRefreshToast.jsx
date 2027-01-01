// Bildirim hapı: alt uygulamalardaki kısa bildirimle aynı nesne (obsidyen hap, üstten ışık, tek eylem).
// Kaynaktaki büyük kutunun yerine geçer; çağrı biçimi (`state, title, detail, current/total, action…`) aynı.
// Yeri `src/styles/toasts.css`te: geniş ekranda başlığın altında ortada, telefonda alt çubuğun üstünde.
import { useContext } from "react"
import { HugeiconsIcon } from "@hugeicons/react"
import { LocaleContext } from "@/providers/LocaleProvider"

/** Hâlin küçük işareti: iş sürerken dolan halka, bitince çizilen tik, teklifte TYRO küresi. */
function Im({ state, icon, label, pct }) {
  if (state === "loading")
    return (
      <svg className="tyt-halka" viewBox="0 0 20 20" role="progressbar" aria-label={label} aria-valuenow={pct ?? undefined} data-belirsiz={pct == null || undefined}>
        <circle cx="10" cy="10" r="7.5" />
        <circle cx="10" cy="10" r="7.5" pathLength="100" style={{ strokeDasharray: `${Math.max(pct ?? 28, 4)} 100` }} />
      </svg>
    )
  if (state === "success")
    return (
      <svg className="tyt-tik" viewBox="0 0 20 20" aria-hidden="true">
        <path d="M4.5 10.6 8.4 14.4 15.6 6" pathLength="1" />
      </svg>
    )
  if (icon) return <HugeiconsIcon icon={icon} className="tyt-simge" strokeWidth={2} aria-hidden="true" />
  if (state === "error" || state === "warning") return <i className="tyt-nokta" aria-hidden="true" />
  return (
    <i className="tyt-kure" aria-hidden="true">
      <i />
      <i />
    </i>
  )
}

export function DataRefreshToast({ state = "loading", title, detail = "", current = 0, total = 0, action, secondary, icon, onClose }) {
  const kapat = useContext(LocaleContext)?.t?.("toast.close") ?? "Kapat"
  const suruyor = state === "loading"
  const pct = suruyor && total > 0 ? Math.min(100, Math.round((current / total) * 100)) : null
  return (
    <div className="tyt" data-hal={state}>
      <Im state={state} icon={icon} label={title} pct={pct} />
      <p>
        <b>{title}</b>
        {detail && <span className={state === "error" ? "select-text" : undefined}>{detail}</span>}
      </p>
      {pct != null && (
        <span className="tyt-say">
          {current}/{total}
        </span>
      )}
      {action && !suruyor && (
        <button type="button" className="tyt-eylem" onClick={action.onClick}>
          {action.label}
        </button>
      )}
      {secondary && !suruyor && (
        <button type="button" className="tyt-eylem" data-sakin="" onClick={secondary.onClick}>
          {secondary.label}
        </button>
      )}
      {onClose && (
        <button type="button" className="tyt-kapat" onClick={onClose} aria-label={kapat}>
          <svg viewBox="0 0 12 12" aria-hidden="true">
            <path d="M2.5 2.5l7 7M9.5 2.5l-7 7" />
          </svg>
        </button>
      )}
    </div>
  )
}
