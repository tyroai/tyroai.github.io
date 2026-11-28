/**
 * Canlı çeviri panelinin kodu ilk niyette iner (fareyle üstüne gelme, odak, dokunuş); o ana kadar
 * header'daki düğme yer tutucudur. Yer tutucuda olan (odakta mıydı, açılsın mı) buradan devredilir
 * (çanın `bellIntent`i ile aynı kalıp). Boşta kendiliğinden inmez: çoğu kişi açmaz.
 */
let resolve
export const liveReady = new Promise((r) => {
  resolve = r
})

export const liveHandoff = { focused: false, open: false }

export const markLiveIntent = () => resolve()

/** Başka yerden açma (Denetim Merkezi'nin kutucuğu): kod inmediyse inince açık gelir. */
export const LIVE_EVENT = "tyro:live-translate"
export function requestLive() {
  liveHandoff.open = true
  markLiveIntent()
  window.dispatchEvent(new Event(LIVE_EVENT))
}

// Dinliyor mu (kutucuğun ve düğmenin durumu): motor yazar, kutucuk okur.
const STATE = "tyro:live-listening"
let listening = false
export const readLiveListening = () => listening
export function setLiveListening(on) {
  if (listening === on) return
  listening = on
  window.dispatchEvent(new Event(STATE))
}
export function subscribeLive(callback) {
  window.addEventListener(STATE, callback)
  return () => window.removeEventListener(STATE, callback)
}
