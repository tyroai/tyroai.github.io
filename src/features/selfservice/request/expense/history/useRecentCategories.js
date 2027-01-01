import { useMemo } from "react"
import { useToday } from "@/hooks/useToday"
import { recentCategories } from "@/features/selfservice/lib/expenseHistory"
import { useRequestData } from "../../requestData"

const NONE = []
const cache = new WeakMap()

export function useRecentCategories() {
  const { expenses } = useRequestData() ?? {}
  const today = useToday()
  return useMemo(() => {
    if (!expenses?.length) return NONE
    const day = today.getTime()
    const hit = cache.get(expenses)
    if (hit?.day === day) return hit.list
    const list = recentCategories(expenses, { today })
    cache.set(expenses, { day, list: list.length ? list : NONE })
    return cache.get(expenses).list
  }, [expenses, today])
}
