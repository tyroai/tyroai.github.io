import { useEffect, useMemo, useRef } from "react"
import { useLocale } from "@/hooks/useLocale"
import { useSelfService } from "@/hooks/useSelfService"
import { withNames } from "@/lib/selfServiceNames"
import "@/lib/i18n/selfService"

/**
 * Self Servis izin kayıtlarını (tür ve durum adlarıyla) sayfaya verir; yalnız Self Servis'i açık
 * kişide çizilir. Liste ve takvimdeki izin satırları ile imzalı form hatırlatması bunlardan.
 */
export function PlanLeaves({ onLeaves, refresh = 0 }) {
  const { t } = useLocale()
  const { data, refresh: reload } = useSelfService()
  // Sayfanın Yenile'si (sayaç artar): Self Servis kayıtları belleği atlayarak yeniden okunur.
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
