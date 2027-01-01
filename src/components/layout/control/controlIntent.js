let resolve
export const intentReady = new Promise((r) => {
  resolve = r
})

export const handoff = { focused: false, open: false, loaded: false }

export const markIntent = () => resolve()

export const CONTROL_EVENT = "tyro:control"
export function requestControl(mode = "open") {
  if (mode === "open" || !handoff.loaded) handoff.open = true
  markIntent()
  window.dispatchEvent(new CustomEvent(CONTROL_EVENT, { detail: mode }))
}
