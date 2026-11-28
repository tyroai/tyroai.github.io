import { useContext, useEffect, useRef, useState } from "react"
import { toast } from "sonner"
import { useLocale } from "@/hooks/useLocale"
import { SecurityEditContext } from "./detailContext"

/**
 * Kişi satırının taslağı. Ayrıntının üstünde (`PersonDetail`) tutulur: Erişim ↔ Düzenle arasında
 * gidip gelmek kaydedilmemiş değişikliği silmez, alt bilgi (Kaydet) ile form aynı taslağı görür.
 * "Kaydet"e basılana kadar tabloya hiçbir şey yazılmaz.
 *
 * Kendini kilitlememe kuralı: kişi KENDİ tam yöneticiliğini kaldıramaz, kendi satırını silemez.
 */
export function usePersonDraft(upn, name) {
  const { t } = useLocale()
  const edit = useContext(SecurityEditContext)
  const saved = edit.rowsByUpn.get(upn) ?? null
  const [draft, setDraft] = useState(saved)
  const [busy, setBusy] = useState(false)
  const [justSaved, setJustSaved] = useState(false)
  const timer = useRef(0)
  useEffect(() => () => window.clearTimeout(timer.current), [])

  const dirty = Boolean(saved && draft) && JSON.stringify(draft) !== JSON.stringify(saved)
  const patch = (next) => setDraft((d) => ({ ...d, ...next }))

  async function save() {
    setBusy(true)
    try {
      setDraft(await edit.save(draft))
      // Başarı düğmenin kendisinde: kısa bir ✓, ardından düğme sakin hâline döner.
      setJustSaved(true)
      window.clearTimeout(timer.current)
      timer.current = window.setTimeout(() => setJustSaved(false), 1600)
    } catch (err) {
      toast.error(t("security.edit.failed"), { description: String(err?.message ?? err).slice(0, 300) })
    } finally {
      setBusy(false)
    }
  }

  async function remove() {
    if (!window.confirm(t("security.edit.deleteConfirm", { name }))) return
    setBusy(true)
    try {
      await edit.remove(saved)
      toast.success(t("security.edit.deleted"))
    } catch (err) {
      setBusy(false)
      toast.error(t("security.edit.failed"), { description: String(err?.message ?? err).slice(0, 300) })
    }
  }

  return {
    editable: Boolean(saved && draft),
    saved,
    draft,
    busy,
    dirty,
    justSaved,
    self: upn === edit.myUpn,
    others: [...edit.rowsByUpn.values()],
    patch,
    save,
    reset: () => setDraft(saved),
    remove,
  }
}
