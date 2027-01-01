import { useMemo } from "react"
import { useSelfServiceV2 } from "@/features/selfservice/v2/useSelfServiceV2"
import { SlotSelect } from "../../SlotSelect"
import { useRecentCategories } from "./useRecentCategories"

export function CategorySelect(props) {
  const recent = useRecentCategories()
  const v2 = useSelfServiceV2()
  const titles = v2?.options
  const slot = useMemo(
    () => (titles?.length ? { ...props.slot, options: titles.map((o) => o.title) } : props.slot),
    [titles, props.slot],
  )
  return <SlotSelect {...props} slot={slot} recent={recent} />
}
