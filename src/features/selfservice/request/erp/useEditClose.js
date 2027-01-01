import { useState } from "react"
import { useSelfServiceV2 } from "@/features/selfservice/v2/useSelfServiceV2"
import { encodeForm } from "@/lib/requestDrafts"

/**
 * Self Servis v2'de Düzenle ile açılan formun kapanışı: taslak zaten ERP'de, yerel taslak tutulmaz.
 * `changed`: form açıldığı hâlden farklı mı (değilse kapatmak sormaz). `save`: "ERP'ye kaydet" —
 * masrafta Kaydet'in, avansta Gönder'in işi (ikisi de taslağı yerinde günceller). v2 dışında ya da
 * yeni formda `edit` false, her şey bugünkü gibi.
 */
export function useEditClose({ kind, form, open, footer }) {
  const v2 = useSelfServiceV2()
  const edit = Boolean(v2) && v2.editKind === kind
  const key = edit ? JSON.stringify(encodeForm(form.snapshot())) : ""
  // Açılıştaki hâl: ilk çizimde bir kez (taslağın değerleriyle dolu gelir).
  const [start, setStart] = useState(null)
  if (edit && open && start === null) setStart(key)
  if (!open && start !== null) setStart(null)
  return {
    edit,
    changed: edit ? start !== null && key !== start : undefined,
    save: edit ? (footer?.onSave ?? footer?.onClick ?? null) : null,
  }
}
