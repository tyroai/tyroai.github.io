import { useEffect, useMemo, useRef } from "react"
import { useLocale } from "@/hooks/useLocale"
import { useSelfService } from "@/hooks/useSelfService"
import { withNames } from "@/lib/selfServiceNames"
import "@/lib/i18n/selfService"

export function PlanLeaves({ onLeaves, refresh = 0 }) {
  const { t } = useLocale()
  const { data, refresh: reload } = useSelfService()
  const reloadRef = useRef(reload)
  useEffect(() => {
    reloadRef.current = reload
  })
  useEffect(() => {
    if (refresh) reloadRef.current()
  }, [refresh])
  const leaves = useMemo(() => withNames(data, t)?.leaves, [data, t])
  useEffect(() => {
    onLeaves(leaves ?? EMPTY)
  }, [leaves, onLeaves])
  return null
}
const EMPTY = []
