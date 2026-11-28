import { useEffect, useMemo } from "react"
import { useLocale } from "@/hooks/useLocale"
import { useSelfService } from "@/hooks/useSelfService"
import { withNames } from "@/lib/selfServiceNames"
import "@/lib/i18n/selfService"

/**
 * Self Servis izin kayıtlarını (tür ve durum adlarıyla) sayfaya verir; yalnız Self Servis'i açık
 * kişide çizilir. Liste ve takvimdeki izin satırları ile imzalı form hatırlatması bunlardan.
 */
export function PlanLeaves({ onLeaves }) {
  const { t } = useLocale()
  const { data } = useSelfService()
  const leaves = useMemo(() => withNames(data, t)?.leaves, [data, t])
  useEffect(() => {
    onLeaves(leaves ?? EMPTY)
  }, [leaves, onLeaves])
  return null
}
const EMPTY = []
