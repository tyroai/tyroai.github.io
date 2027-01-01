import { useCallback, useSyncExternalStore } from "react"

const FRAME_REM = 7.25

let rootPx = null
function readRoot() {
  if (rootPx == null) rootPx = parseFloat(getComputedStyle(document.documentElement).fontSize) || 16
  return rootPx
}

function subscribe(cb) {
  const onResize = () => {
    rootPx = null
    cb()
  }
  window.addEventListener("resize", onResize)
  return () => window.removeEventListener("resize", onResize)
}

export function useGridRoom(minRem) {
  const get = useCallback(() => window.innerWidth >= (minRem + FRAME_REM) * readRoot(), [minRem])
  return useSyncExternalStore(subscribe, get, () => false)
}
