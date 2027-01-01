import { useMemo } from "react"
import { useSelfServiceV2 } from "@/features/selfservice/v2/useSelfServiceV2"
import { useRequestData } from "../../requestData"

export function useExpenseHistory() {
  const { expenses } = useRequestData() ?? {}
  const editing = useSelfServiceV2()?.editing ?? null
  return useMemo(
    () => (editing && expenses ? expenses.filter((e) => e.number !== editing) : expenses),
    [expenses, editing],
  )
}
