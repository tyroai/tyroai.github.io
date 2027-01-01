import { useEffect } from "react"
import { onEdit, takeEdit } from "@/lib/requestEdits"
import { TABS } from "./kinds"
import { useRequestOpener } from "./useRequestOpener"
import { takeNarrated } from "@/lib/narrateHandoff"

/** "YYYY-AA-GG" → yerel gün; bozuksa null. */
function dayOf(value) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value ?? "")
  if (!m) return null
  const d = new Date(+m[1], +m[2] - 1, +m[3])
  return d.getMonth() === +m[2] - 1 ? d : null
}

/**
 * Self Servis'in talep penceresi ve Temsilci ata penceresi: açış `useRequestOpener`da (`onNew`);
 * burada yalnız bu sayfaya özgü iki kapı:
 * - Sohbetteki talep kartının "Formda düzenle"si: gönderilen form dolu açılır.
 * - Adresteki `?new=leave|expense|advance` (karşılama çekmecesi, İzin bakiyem kartı): form hemen,
 *   bir kez açılır; izinde `&day=YYYY-AA-GG` o günle dolu (kartın köprü önerisi).
 *   Parametreler silinir — yenileyince yeniden açılmaz.
 */
export function useRequestDialogs({ params, setParams }) {
  const { form, setForm, delegate, setDelegate, onNew, seqRef } = useRequestOpener()

  useEffect(() => {
    const openEdit = () => {
      const edit = takeEdit()
      if (!edit) return
      setForm({
        kind: edit.kind,
        seq: ++seqRef.current,
        from: null,
        initial: edit.initial,
        origin: {
          type: "edit",
          missing: edit.missing,
          v2: edit.v2 === true,
          target: edit.target ?? null,
        },
      })
    }
    openEdit()
    return onEdit(openEdit)
  }, [setForm, seqRef])

  // Form kayıtları BEKLEMEZ: karşılama çekmecesinden ya da İzin bakiyem kartından gelince hemen
  // açılır, ERP verisi (bakiye, eski izinler, önceki avanslar) geldikçe yerine oturur; gönder
  // düğmesi veri gelene dek hazırlanıyor (`useErpDirect` › `pending`).
  const wanted = params.get("new")
  const day = params.get("day")
  useEffect(() => {
    if (!wanted) return
    if (TABS.some((x) => x.id === wanted)) {
      const on = wanted === "leave" ? dayOf(day) : null
      // Kadran'ın "TYRO'ya anlat"ı: anlaşılan değerler bellekte bekler (adreste değil).
      const told = takeNarrated(wanted)
      onNew(wanted, null, told ?? (on ? { values: { start: on, end: on } } : null))
    }
    setParams(
      (prev) => {
        const next = new URLSearchParams(prev)
        next.delete("new")
        next.delete("day")
        return next
      },
      { replace: true },
    )
  }, [wanted, day, onNew, setParams])

  return { form, setForm, delegate, setDelegate, onNew }
}
