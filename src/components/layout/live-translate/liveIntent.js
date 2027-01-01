let resolve
export const liveReady = new Promise((r) => {
  resolve = r
})

export const liveHandoff = { focused: false, open: false }

export const markLiveIntent = () => resolve()

export const LIVE_EVENT = "tyro:live-translate"
export function requestLive() {
  liveHandoff.open = true
  markLiveIntent()
  window.dispatchEvent(new Event(LIVE_EVENT))
}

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
