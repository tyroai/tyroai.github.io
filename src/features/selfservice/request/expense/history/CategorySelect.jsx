import { useMemo } from "react"
import { useSelfServiceV2 } from "@/features/selfservice/v2/useSelfServiceV2"
import { SlotSelect } from "../../SlotSelect"
import { useRecentCategories } from "./useRecentCategories"

/**
 * Masraf kategorisinin seçicisi: `SlotSelect` + en üstte kişinin "Son kullandıkların"ı (ERP
 * geçmişi varsa). Kalemin yazdığı kategoriler listeye katılmaz: seçerken sıra kaymasın, el
 * alıştığı yeri bulsun. Self Servis v2'de liste ERP'den, yansıtma şirketinin kategorileri.
 */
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
