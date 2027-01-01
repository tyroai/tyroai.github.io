
let isBrave = false
const listeners = new Set()

if (typeof navigator !== "undefined" && typeof navigator.brave?.isBrave === "function") {
  navigator.brave
    .isBrave()
    .then((v) => {
      isBrave = !!v
      for (const fn of listeners) {
        try {
          fn()
        } catch {
        }
      }
    })
    .catch(() => {
    })
}

export function getIsBrave() {
  return isBrave
}

export function subscribeBrave(callback) {
  listeners.add(callback)
  return () => listeners.delete(callback)
}
