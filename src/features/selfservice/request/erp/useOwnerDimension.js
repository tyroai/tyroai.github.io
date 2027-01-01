import { useEffect, useState } from "react"
import { readV2Dimension } from "@/features/selfservice/v2/lib/v2Api"
import { SELF } from "@/lib/expenseHead"

/**
 * Masraf başlığındaki sahip: kişinin kendisi ("") ya da ona yetki devretmiş kişinin adresi
 * (`erpPayloads.js` › expenseHeader ile aynı kural).
 */
export function dimensionOwner(form, alias) {
  const picked = String(form?.head?.owner ?? "")
  return picked && picked !== SELF && picked !== alias ? picked : ""
}

/**
 * Masraf formu açılır açılmaz (ve sahip değişince) sahibin bordro istihdamında departman / maliyet
 * merkezi var mı diye bakar: eksikse kişi formu boşuna doldurmasın, uyarı baştan görünsün ve
 * Kaydet / Onaya gönder kapalı kalsın. Okuma düşerse `null` — engellemez; Kaydet anındaki ve
 * görevlideki denetim yine çalışır. Sonuç `{ missing, company, other }` ya da `null`.
 */
export function useOwnerDimension({ enabled, owner }) {
  const [state, setState] = useState(null)
  useEffect(() => {
    if (!enabled) return undefined
    let live = true
    readV2Dimension(owner)
      .then((d) => live && setState({ ...d, owner }))
      .catch(() => live && setState(null))
    return () => {
      live = false
    }
  }, [enabled, owner])
  // Sahip değişti, yeni cevap henüz gelmedi: eski kişinin sonucu gösterilmez.
  if (!enabled || !state || state.owner !== owner) return null
  return state.missing ? { missing: true, company: state.company, other: Boolean(owner) } : null
}
