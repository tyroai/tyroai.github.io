import { useEffect } from "react"
import { useSelfServiceV2 } from "./useSelfServiceV2"

const UNIT_FIELDS = ["costCenter", "department"]

/** Kalem ayrıntısındaki v2 alanları (bağlam dışında boş: bugünkü Self Servis değişmez). */
export const useUnitFields = () => (useSelfServiceV2() ? UNIT_FIELDS : [])

/**
 * Merkez / departman listesini masraf formu açılınca arka planda ister: kişi Ayrıntı'yı açtığında
 * liste çoğunlukla hazır olur. Sayfa ömrü boyunca bir kez (`SelfServiceV2Context` › loadUnits).
 */
export function usePrefetchUnits(enabled) {
  const v2 = useSelfServiceV2()
  const want = enabled ? v2?.wantUnits : undefined
  const has = Boolean(v2?.units)
  useEffect(() => {
    if (!has) want?.()
  }, [want, has])
}
