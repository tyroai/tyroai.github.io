import { HugeiconsIcon } from "@hugeicons/react"
import BulbIcon from "@hugeicons/core-free-icons/BulbIcon"
import { useLocale } from "@/hooks/useLocale"

/** İpucu satırı: küçük ampul + metin; ekran okuyucuya "İpucu:" diye okunur. */
export function Hint({ children, className }) {
  const { t } = useLocale()
  return (
    <p className={className ? `pp-hint ${className}` : "pp-hint"}>
      <HugeiconsIcon icon={BulbIcon} className="pp-hint-ico" aria-hidden="true" />
      <span>
        <span className="sr-only">{t("plan.hint.label")}: </span>
        {children}
      </span>
    </p>
  )
}
