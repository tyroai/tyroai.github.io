import { useMemo } from "react"
import { useLocale } from "@/hooks/useLocale"
import { makeCotFormat } from "./format"

export function useCotFormat() {
  const { t, locale } = useLocale()
  return useMemo(() => makeCotFormat(locale, t), [locale, t])
}
