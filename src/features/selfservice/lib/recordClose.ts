import { useEffect, useRef } from "react"

// Kayıt penceresinin içinden kapatma (taslak silindi, Düzenle formu açılıyor): pencere kapatma
// düğmesiyle AYNI yoldan kapanır. Adresi yerinde değiştirmek tarih adımlarıyla (`useBackToClose`)
// çakışıyor, Geri adımı silinen kaydın adresine dönüp "kayıt bulunamadı" gösteriyordu.
const EVENT = "tyro:record-close"

export const closeOpenRecord = () => window.dispatchEvent(new Event(EVENT))

/** Sayfa: `close` pencerenin kapanış işi (kapatma düğmesininkiyle aynı). */
export function useRecordCloseRequest(close: () => void) {
  const ref = useRef(close)
  useEffect(() => {
    ref.current = close
  })
  useEffect(() => {
    const on = () => ref.current()
    window.addEventListener(EVENT, on)
    return () => window.removeEventListener(EVENT, on)
  }, [])
}
