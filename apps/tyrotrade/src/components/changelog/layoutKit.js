import { useLayoutEffect, useState } from "react"
import { useIsMobile } from "@/hooks/use-mobile"
import { useMediaQuery } from "@/hooks/useMediaQuery"

/**
 * Ok tuşlarıyla tek seçimli grupta gezinme: sağ/aşağı sonraki, sol/yukarı önceki (uçlarda sarar),
 * Home ilk, End son; sağdan sola dilde yatay oklar yer değiştirir. Gezinme tuşu değilse -1.
 */
export function rovingIndex(key, at, count, rtl = false) {
  if (count < 1) return -1
  const last = count - 1
  const next = rtl ? "ArrowLeft" : "ArrowRight"
  const prev = rtl ? "ArrowRight" : "ArrowLeft"
  if (key === next || key === "ArrowDown") return at >= last ? 0 : at + 1
  if (key === prev || key === "ArrowUp") return at <= 0 ? last : at - 1
  if (key === "Home") return 0
  if (key === "End") return last
  return -1
}

/** Öğenin yazı yönü sağdan sola mı (oklar ters çalışsın). */
export const isRtl = (el) => Boolean(el) && getComputedStyle(el).direction === "rtl"

/**
 * Öğeyi YALNIZ verilen kaydırıcıda başa getirir (`scroll-margin-top` payıyla). `scrollIntoView`
 * değil: sayfa sonunda yer kalmayınca düzenin `overflow-hidden` kabını da kaydırıp başlığı örter.
 */
export function reveal(box, el, smooth) {
  if (!box || !el) return
  const margin = parseFloat(getComputedStyle(el).scrollMarginTop) || 0
  const top = el.getBoundingClientRect().top - box.getBoundingClientRect().top + box.scrollTop
  box.scrollTo({ top: Math.max(0, top - margin), behavior: smooth ? "smooth" : "auto" })
}

// Yatay telefon: kısa ve kaba işaretçili ekran her zaman tek sütun.
const SHORT_TOUCH = "(max-height: 500px) and (pointer: coarse)"
const COARSE = "(pointer: coarse)"
const PHONE_MAX = 640

/**
 * İki bölmeli (sol panel + içerik) düzen mi: kaydırıcı kabı en az `min` px genişliğindeyse. Kabı
 * ölçer (görüntü alanını değil): sohbet rıhtımı açılınca kap daralır ve sayfa tek sütuna döner.
 * Ölçüm boyamadan önce (layout effect): düzen bir kare bile yanlış çizilmez.
 */
export function usePaneLayout(ref, min) {
  const shortTouch = useMediaQuery(SHORT_TOUCH)
  const [wide, setWide] = useState(() => typeof window !== "undefined" && window.innerWidth >= min)
  useLayoutEffect(() => {
    const el = ref.current
    if (!el) return undefined
    const read = (width) => setWide(width >= min)
    read(el.clientWidth)
    if (typeof ResizeObserver === "undefined") return undefined
    const observer = new ResizeObserver(([entry]) => read(entry.contentRect.width))
    observer.observe(el)
    return () => observer.disconnect()
  }, [ref, min])
  return wide && !shortTouch
}

/**
 * Telefon düzeni mi: kap dar (< 40rem) ve ekran telefon ya da dokunmatik (tablet); ya da yatay
 * telefon. Fareli masaüstü dar kapta (rıhtım açık) masaüstü düzeninde kalır.
 */
export function usePhoneLayout(ref) {
  const mobile = useIsMobile()
  const coarse = useMediaQuery(COARSE)
  const shortTouch = useMediaQuery(SHORT_TOUCH)
  const [narrow, setNarrow] = useState(
    () => typeof window !== "undefined" && window.innerWidth < PHONE_MAX,
  )
  useLayoutEffect(() => {
    const el = ref.current
    if (!el) return undefined
    const read = (width) => setNarrow(width < PHONE_MAX)
    read(el.getBoundingClientRect().width)
    if (typeof ResizeObserver === "undefined") return undefined
    const observer = new ResizeObserver(([entry]) => read(entry.contentRect.width))
    observer.observe(el)
    return () => observer.disconnect()
  }, [ref])
  return shortTouch || ((mobile || coarse) && narrow)
}
