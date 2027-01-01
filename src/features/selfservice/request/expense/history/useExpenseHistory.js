import { useMemo } from "react"
import { useSelfServiceV2 } from "@/features/selfservice/v2/useSelfServiceV2"
import { useRequestData } from "../../requestData"

/**
 * Kalem uyarılarının ("daha önce girilmiş olabilir") karşılaştırdığı geçmiş masraflar. v2'de
 * düzenlenen taslak ERP'de zaten var: kendisi geçmişten çıkar, kalemleri kendine benzemesin.
 */
export function useExpenseHistory() {
  const { expenses } = useRequestData() ?? {}
  const editing = useSelfServiceV2()?.editing ?? null
  return useMemo(
    () => (editing && expenses ? expenses.filter((e) => e.number !== editing) : expenses),
    [expenses, editing],
  )
}
