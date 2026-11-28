import LockKeyIcon from "@hugeicons/core-free-icons/LockKeyIcon"
import { Card, EmptyState } from "@/cbot/ui"
import { useLocale } from "@/hooks/useLocale"

/**
 * Ülke kırılımı kaynakta yetkili erişimin arkasında; erişim yokken tahmin ya da başka bir
 * kaynaktan türetme yapılmaz, durum açıkça söylenir.
 */
export function CountryNote({ countries }) {
  const { t } = useLocale()
  if (countries?.available) return null
  return (
    <Card title={t("cbot.exportSales.countries.title")} bare>
      <EmptyState icon={LockKeyIcon} title={t("cbot.exportSales.countries.waiting")}>
        {t("cbot.exportSales.countries.body")}
      </EmptyState>
    </Card>
  )
}
