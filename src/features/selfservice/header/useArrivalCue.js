import { useEffect, useRef } from "react"
import { useLocale } from "@/hooks/useLocale"
import { notify } from "@/lib/notify"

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
