let deferred = null
let installed = false
let guide = false
let snapshot = { canPrompt: false, installed: false, ios: false, guide: false }
const listeners = new Set()

function isStandalone() {
  return (
    window.matchMedia?.("(display-mode: standalone)").matches ||
    window.navigator.standalone === true
  )
}

export function isIosSafari(nav = typeof navigator === "undefined" ? null : navigator) {
  if (!nav) return false
  const ua = nav.userAgent ?? ""
  const ios = /iPad|iPhone|iPod/.test(ua) || (nav.platform === "MacIntel" && nav.maxTouchPoints > 1)
  return ios && /Safari/.test(ua) && !/CriOS|FxiOS|EdgiOS/.test(ua)
}

function emit() {
  snapshot = {
    canPrompt: Boolean(deferred) && !installed,
    installed,
    ios: !installed && isIosSafari(),
    guide,
  }
  listeners.forEach((fn) => fn())
}

if (typeof window !== "undefined") {
  installed = isStandalone()
  window.addEventListener("beforeinstallprompt", (e) => {
    e.preventDefault()
    deferred = e
    emit()
  })
  window.addEventListener("appinstalled", () => {
    installed = true
    deferred = null
    emit()
  })
  emit()
}

export const pwaSnapshot = () => snapshot

export function subscribePwa(fn) {
  listeners.add(fn)
  return () => listeners.delete(fn)
}

export async function promptInstall() {
  if (!deferred) return null
  const e = deferred
  e.prompt()
  let outcome = "dismissed"
  try {
    outcome = (await e.userChoice)?.outcome ?? outcome
  } catch {
  }
  deferred = null
  emit()
  return outcome
}

export function setInstallGuide(open) {
  guide = Boolean(open)
  emit()
}

export function startInstall() {
  if (deferred) return promptInstall()
  if (isIosSafari()) setInstallGuide(true)
  return Promise.resolve(null)
}
