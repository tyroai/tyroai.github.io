import { HugeiconsIcon } from "@hugeicons/react"
import RefreshIcon from "@hugeicons/core-free-icons/RefreshIcon"
import { useLocale } from "@/hooks/useLocale"
import "./skyUnavailable.css"

export function SkyUnavailable({ onRetry }) {
  const { t } = useLocale()
  return (
    <span className="sky-weather__reading sky-weather__unavailable">
      <span role="status" className="sky-weather__unavailable-text">
        {t("myspace.weather.unavailable")}
      </span>
      <button type="button" className="sky-weather__retry" onClick={onRetry}>
        <HugeiconsIcon icon={RefreshIcon} strokeWidth={1.9} aria-hidden="true" />
        {t("myspace.weather.retry")}
      </button>
    </span>
  )
}
