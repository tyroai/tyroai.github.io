import { useEffect } from "react"
import { useSelfServiceV2 } from "./useSelfServiceV2"

const UNIT_FIELDS = ["costCenter", "department"]

export const useUnitFields = () => (useSelfServiceV2() ? UNIT_FIELDS : [])

export function usePrefetchUnits(enabled) {
  const v2 = useSelfServiceV2()
  const want = enabled ? v2?.wantUnits : undefined
  const has = Boolean(v2?.units)
  useEffect(() => {
    if (!has) want?.()
  }, [want, has])
}
