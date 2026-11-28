import { useCallback, useEffect, useRef, useState } from "react"
import { entryFields, hitsControl, isEntry } from "@/lib/textEntry"

// Parmak bu kadar kayınca dokunuş kaydırma sayılır.
const DRAG_PX = 10

type Focus = { index: number; count: number }
const NONE: Focus = { index: -1, count: 0 }

/**
 * Alt çekmecenin gövdesinde yazarken klavye (telefon): hangi alan odakta, gövdede kaç alan var ve
 * klavyeyi kapatma hareketleri. iOS'un formlarındaki gibi gövde kaydırılınca ya da boş bir yere
 * dokununca odaktaki alan bırakılır, klavye iner — kişi "Bitti"yi aramak zorunda kalmaz. Odaktaki
 * alana dokunarak başlayan kaydırma (metin seçme, imleci taşıma) klavyeyi kapatmaz.
 * Dönüş: `typing` (klavye açık ve gövdedeki bir alanda yazılıyor), `index` · `count` (alanın sırası
 * ve gövdedeki alan sayısı, şeridin oklarına), `move(±1)`, `done()`.
 */
export function useSheetKeyboard(body: HTMLElement | null, keyboardUp: boolean) {
  const [focus, setFocus] = useState<Focus>(NONE)
  // Dokunma dinleyicileri her klavye değişiminde yeniden kurulmasın: güncel değer ref'te.
  const upRef = useRef(keyboardUp)
  useEffect(() => {
    upRef.current = keyboardUp
  }, [keyboardUp])

  useEffect(() => {
    if (!body) return undefined
    // Odak alandan alana geçerken arada `body`ye düşer: kararı bir kare sonra ver.
    let frame = 0
    const read = () => {
      cancelAnimationFrame(frame)
      frame = requestAnimationFrame(() => {
        const el = document.activeElement
        if (!isEntry(el) || !body.contains(el)) return setFocus(NONE)
        const fields = entryFields(body)
        setFocus({ index: fields.indexOf(el), count: fields.length })
      })
    }
    read()

    let start: { x: number; y: number; onField: boolean } | null = null
    let dragged = false
    const editing = () => {
      const el = document.activeElement
      return upRef.current && isEntry(el) && body.contains(el) ? el : null
    }
    const onStart = (e: TouchEvent) => {
      const t = e.touches[0]
      dragged = false
      start = t ? { x: t.clientX, y: t.clientY, onField: isEntry(e.target as Element) } : null
    }
    const onMove = (e: TouchEvent) => {
      const t = e.touches[0]
      if (!start || !t || dragged) return
      if (Math.hypot(t.clientX - start.x, t.clientY - start.y) < DRAG_PX) return
      dragged = true
      if (!start.onField) editing()?.blur()
    }
    const onEnd = (e: TouchEvent) => {
      if (start && !dragged && !hitsControl(e.target, body)) editing()?.blur()
      start = null
    }
    body.addEventListener("focusin", read)
    body.addEventListener("focusout", read)
    body.addEventListener("touchstart", onStart, { passive: true })
    body.addEventListener("touchmove", onMove, { passive: true })
    body.addEventListener("touchend", onEnd, { passive: true })
    return () => {
      cancelAnimationFrame(frame)
      body.removeEventListener("focusin", read)
      body.removeEventListener("focusout", read)
      body.removeEventListener("touchstart", onStart)
      body.removeEventListener("touchmove", onMove)
      body.removeEventListener("touchend", onEnd)
    }
  }, [body])

  // Şeridin okları: önceki / sonraki yazı alanı (odak taşınır; görünür kılmayı
  // `useKeepFieldVisible` yapar). Basış odağı çalmaz (şerit `pointerdown`ı engeller), klavye inmez.
  const move = useCallback(
    (step: number) => {
      const fields = entryFields(body)
      const at = fields.indexOf(document.activeElement as HTMLElement)
      fields[at + step]?.focus({ preventScroll: true })
    },
    [body],
  )
  const done = useCallback(() => {
    const el = document.activeElement
    if (isEntry(el) && body?.contains(el)) el.blur()
  }, [body])

  return { typing: keyboardUp && focus.index >= 0, ...focus, move, done }
}
