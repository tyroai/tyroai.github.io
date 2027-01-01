import { useEffect, useRef, useState } from "react"
import { afterBackSettles } from "@/hooks/useBackToClose"

/**
 * "Kaydı göster" (ERP penceresinin ✓'sinde): ayrıntı HEMEN açılır — kaydın az önce yazılan hâliyle
 * (`preview`); kayıt listeye gelince listedeki hâline geçer ve adrese yazılır. `number`: masrafın
 * ve avansın numarası (listede doğrudan aranır); izinde numara yok — gözcünün yakaladığı ilk yeni
 * izin (`arrived`). `find(data, kind, number)`: listedeki kayıt; `open(record)`: adrese yazar.
 */
export function useShowRecord({ data, arrived, find, open }) {
  const [next, setNext] = useState(null)
  const openRef = useRef(open)
  useEffect(() => {
    openRef.current = open
  })

  /** `result`: yazımın sonucu (`number`, `preview`, `draft`); `pending`: "İncelemede" etiketi. */
  const request = (kind, result, pending) => {
    const number = result.number ?? null
    const preview = result.preview && {
      ...result.preview,
      id: number ?? `new-${kind}`,
      number,
      // İzin satırının durumu yok (ERP'de de boş); masraf onaya gitti, v2 taslağı taslak kaldı.
      ...(result.draft
        ? { status: "Draft", statusKind: "draft" }
        : kind === "expense"
          ? { status: pending, statusKind: "pending" }
          : { statusKind: "none" }),
    }
    setNext({ kind, number, preview })
  }

  const target =
    !next || !data
      ? null
      : ((next.number ? find(data, next.kind, next.number) : null) ??
        (arrived?.kind === next.kind ? arrived : null))

  // Kayıt listede hazırsa (v2 taslağı yazılır yazılmaz gelir) adrese, kapanan formun Geri adımı
  // (`useBackToClose`) bittikten sonra yazılır: önce yazılırsa o adım adresi geri alır, pencere açılmaz.
  useEffect(() => {
    if (!target) return undefined
    let live = true
    afterBackSettles(() => {
      if (!live) return
      setNext(null)
      openRef.current(target)
    })
    return () => {
      live = false
    }
  }, [target])

  return { request, target, preview: next?.preview ?? null, clear: () => setNext(null) }
}
