import { useEffect, useRef } from "react"
import { useLocale } from "@/hooks/useLocale"
import { notify } from "@/lib/notify"

/**
 * Yeni kaydın geldiği an gözden kaçmasın: durum satırı ekranda değilse (liste aşağı kaydırıldı)
 * ya da talep sohbetten gittiyse (dikkat sohbette) sağ altta "Aç"lı bildirim çıkar. Satır
 * görünür ve talep doğrudan ERP'ye gittiyse satırın kendi canlanması yeter: aynı haber iki yerde
 * söylenmez. Kayıt başına bir kez. `lineRef`: satırın kabı; `name`: kaydın kısa adı.
 */
export function useArrivalCue({ arrived, name, via, lineRef, onOpen }) {
  const { t } = useLocale()
  const told = useRef(null)
  const open = useRef(onOpen)
  useEffect(() => {
    open.current = onOpen
  })
  useEffect(() => {
    if (!arrived || told.current === arrived.id) return
    told.current = arrived.id
    const box = lineRef.current?.getBoundingClientRect()
    const inView = Boolean(box) && box.top >= 0 && box.bottom <= window.innerHeight
    if (inView && via === "erp") return
    notify.success(t("selfService.watch.arrivedToast", { name }), {
      action: { label: t("selfService.watch.open"), onClick: () => open.current(arrived) },
    })
  }, [arrived, name, via, lineRef, t])
}
