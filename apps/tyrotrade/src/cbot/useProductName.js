import { useMemo } from "react"
import { PRODUCT_LABEL_KEY } from "@/cbot/products"
import { useLocale } from "@/hooks/useLocale"

/** Ürün adı ve cümle ortasında kullanılacak küçük harfli hâli (TR "Mısır" → "mısır"). */
export function useProductName(product) {
  const { t, locale } = useLocale()
  return useMemo(() => {
    const name = t(PRODUCT_LABEL_KEY[product] ?? "cbot.product.corn")
    return { name, nameLc: name.toLocaleLowerCase(locale) }
  }, [t, locale, product])
}
