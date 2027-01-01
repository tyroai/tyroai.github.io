import { createContext, useContext, useMemo } from "react"
import { useLocale } from "@/hooks/useLocale"
import { submittedMatch } from "@/features/selfservice/lib/expenseHistory"
import { useRequestData } from "../../requestData"

export const LineWarningsContext = createContext(null)

export function useLineWarning(row) {
  const all = useContext(LineWarningsContext)
  const { expenses } = useRequestData() ?? {}
  const { locale } = useLocale()
  const values = row?.values
  const own = useMemo(() => {
    if (all || !values) return null
    const submitted = submittedMatch(values, expenses, locale)
    return submitted ? { submitted, twins: [] } : null
  }, [all, values, expenses, locale])
  return all ? (all.get(row?.id) ?? null) : own
}
