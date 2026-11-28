import { useLayoutEffect, useRef } from "react"
import { HugeiconsIcon } from "@hugeicons/react"
import RotateCcwIcon from "@hugeicons/core-free-icons/RotateCcwIcon"
import RotateCwIcon from "@hugeicons/core-free-icons/RotateCwIcon"
import { useLocale } from "@/hooks/useLocale"

/**
 * Gezinirken kadranın içinde "Şimdi" kapsülü (gerçek saatle): basınca kadran yumuşakça gerçek
 * saate döner. Simge dönüşün yönünü söyler (ileri gezildiyse geri dönüş). Yeri yüze göre: kadranın
 * yazısız bölgesi (`face.pill`).
 */
export function NowPill({ time, future, y, vb, onBack }) {
  const { t } = useLocale()
  const ref = useRef(null)
  useLayoutEffect(() => {
    const node = ref.current
    const box = node?.parentElement
    if (!node || !box) return
    const h = box.getBoundingClientRect().height
    node.style.top = `${Math.round(h / 2 + (y * h) / (2 * vb) - node.offsetHeight / 2)}px`
  }, [y, vb])
  return (
    <button ref={ref} type="button" className="kd-now kd-press" onClick={onBack}>
      <span className="kd-now-dot" aria-hidden="true" />
      <HugeiconsIcon
        icon={future ? RotateCcwIcon : RotateCwIcon}
        strokeWidth={2}
        aria-hidden="true"
        className="kd-now-ic"
      />
      <span>{t("kadran.now")}</span>
      <span className="num kd-now-t">{time}</span>
      <span className="sr-only">{t("kadran.nowBack")}</span>
    </button>
  )
}
