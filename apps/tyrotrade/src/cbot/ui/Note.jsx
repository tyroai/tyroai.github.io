import { HugeiconsIcon } from "@hugeicons/react"
import Alert02Icon from "@hugeicons/core-free-icons/Alert02Icon"
import InformationCircleIcon from "@hugeicons/core-free-icons/InformationCircleIcon"

/** Kısa açıklama ya da uyarı satırı (HIG: durum bilgisi sayfanın içinde, ilgili öğenin yanında). */
export function Note({ tone = "info", role, children }) {
  return (
    <div className="cbot-note t-callout" data-tone={tone} role={role ?? (tone === "warn" ? "note" : undefined)}>
      <HugeiconsIcon icon={tone === "warn" ? Alert02Icon : InformationCircleIcon} size={16} strokeWidth={1.75} />
      <p>{children}</p>
    </div>
  )
}
