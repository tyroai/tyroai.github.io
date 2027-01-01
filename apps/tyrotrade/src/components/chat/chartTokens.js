import { useMemo } from "react"
import { useLocale } from "@/hooks/useLocale"


export const SERIES_TOKENS = [
  "var(--series-1)",
  "var(--series-2)",
  "var(--series-3)",
  "var(--series-4)",
  "var(--series-5)",
]

export function useCompact(unit) {
  const { locale } = useLocale()
  return useMemo(() => {
    const fmt = new Intl.NumberFormat(locale || "tr", {
      notation: "compact",
      maximumFractionDigits: 1,
    })
    const full = new Intl.NumberFormat(locale || "tr", { maximumFractionDigits: 2 })
    const small = new Intl.NumberFormat(locale || "tr", { maximumFractionDigits: 2 })
    return {
      tick: (v) => fmt.format(v),
      label: (v) => (v !== 0 && Math.abs(v) < 1 ? small.format(v) : fmt.format(v)),
      full: (v) => `${full.format(v)}${unit ? ` ${unit}` : ""}`,
      plain: (v) => full.format(v),
    }
  }, [locale, unit])
}
