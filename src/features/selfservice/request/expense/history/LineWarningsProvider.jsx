import { useMemo } from "react"
import { useLocale } from "@/hooks/useLocale"
import { lineWarnings } from "@/features/selfservice/lib/expenseInsights"
import { LineWarningsContext } from "./lineWarningsContext"
import { useExpenseHistory } from "./useExpenseHistory"

/** Kalemlerin uyarılarını (`lineWarnings`) altındaki satırlara ve kartlara verir. */
export function LineWarningsProvider({ rows, children }) {
  const history = useExpenseHistory()
  const { locale } = useLocale()
  const value = useMemo(() => lineWarnings(rows, history, locale), [rows, history, locale])
  return <LineWarningsContext value={value}>{children}</LineWarningsContext>
}
