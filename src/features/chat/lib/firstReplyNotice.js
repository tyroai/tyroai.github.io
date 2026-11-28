import { useSyncExternalStore } from "react"

/**
 * "Asistan çalışıyor" — sohbetin ilk mesajında bir kez, sohbet başlığının çizgisinin hemen altında
 * geçici şerit (`ChatHeader` › `FirstReplyStrip`). Eskiden Sonner bildirimiydi: sağ panelde sağ
 * üstte ayrı bir kart, sayfada ekranın üstü (ürün sahibi: "başlığın altında geçici şerit gibi
 * çıksın, kapatma tuşu olsun"). Kalıcı tek `ChatScreen` olduğu için durum modül düzeyinde: sayfa ↔
 * panel geçişinde şerit kaybolmaz. `duration` sonra kendiliğinden kalkar; × hemen kaldırır.
 */
let visible = false
let timer = null
const listeners = new Set()

function set(next) {
  if (visible === next) return
  visible = next
  for (const cb of listeners) cb()
}

export function showFirstReplyNotice({ duration = 6000 } = {}) {
  clearTimeout(timer)
  set(true)
  timer = setTimeout(() => set(false), duration)
}

export function hideFirstReplyNotice() {
  clearTimeout(timer)
  set(false)
}

function subscribe(cb) {
  listeners.add(cb)
  return () => listeners.delete(cb)
}

export const useFirstReplyNotice = () =>
  useSyncExternalStore(
    subscribe,
    () => visible,
    () => false,
  )
