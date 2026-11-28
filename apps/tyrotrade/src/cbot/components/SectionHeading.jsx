import { Link } from "react-router-dom"
import { HugeiconsIcon } from "@hugeicons/react"
import ArrowRight01Icon from "@hugeicons/core-free-icons/ArrowRight01Icon"
import { cbotPage } from "@/cbot/routes"
import { useLocale } from "@/hooks/useLocale"

/** Birleşik sayfalarda bölüm başlığı: sayfa adı + tek satır açıklama + sayfaya git (simge ve karo yok). */
export function SectionHeading({ pageId, product }) {
  const { t } = useLocale()
  const page = cbotPage(pageId)
  return (
    <div className="cbot-section-head">
      <div className="cbot-section-titles">
        <h2 className="t-title2">{t(page.labelKey)}</h2>
        <p className="t-callout l2">{t(page.helpKey)}</p>
      </div>
      <Link className="cbot-section-link t-callout" to={`${page.path}?p=${product}`}>
        {t("cbot.products.open")}
        <HugeiconsIcon icon={ArrowRight01Icon} size={14} strokeWidth={2} />
      </Link>
    </div>
  )
}
