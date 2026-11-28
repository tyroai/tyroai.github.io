import { CBOT_GROUPS, cbotPage } from "@/cbot/routes"
import { useProductName } from "@/cbot/useProductName"
import { useLocale } from "@/hooks/useLocale"

/** Sayfa başlığının üst satırı: "Arz ve Talep · Mısır" (hangi grup, hangi ürün). */
export function useEyebrow(pageId, product) {
  const { t } = useLocale()
  const { name } = useProductName(product)
  const group = CBOT_GROUPS.find((g) => g.id === cbotPage(pageId).group)
  return `${t(group.labelKey)} · ${name}`
}
