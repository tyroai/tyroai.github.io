import { useEffect } from "react"
import { placeToastStack, registerToastAvoid } from "@/lib/toastAvoid"

/**
 * Bildirimin üstüne oturmaması gereken kutu (sohbetin yazı kutusu gibi). Kaynakta yer yalnız bildirim çıkarken
 * hesaplanıyordu: bildirim açıkken sohbete geçen kişi telefonda yazı kutusunu örtülü buluyordu. Burada kutu
 * gelince, büyüyünce ve gidince de hesaplanır.
 */
export function useToastAvoid(ref, side) {
  useEffect(() => {
    const el = ref.current
    if (!el) return undefined
    const leave = registerToastAvoid(el, side)
    const size = new ResizeObserver(() => placeToastStack())
    size.observe(el)
    return () => {
      size.disconnect()
      leave()
      placeToastStack()
    }
  }, [ref, side])
}
