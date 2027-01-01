import { useLocale } from "@/hooks/useLocale"
import { formatCount } from "@/lib/intl-cache"

export function CountText({ n }) {
  const { locale } = useLocale()
  return formatCount(locale, n)
}
