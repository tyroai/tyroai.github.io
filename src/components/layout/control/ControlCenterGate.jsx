import { lazy, Suspense, useEffect } from "react"
import { ControlButton } from "./ControlButton"
import { handoff, intentReady, markIntent, requestControl } from "./controlIntent"

const ControlCenter = lazy(() => intentReady.then(() => import("./ControlCenter")))

function onFocus() {
  handoff.focused = true
  markIntent()
}

function onBlur(e) {
  if (e.relatedTarget) handoff.focused = false
}

function onClick() {
  handoff.open = true
  markIntent()
}

const isHotkey = (e) => (e.metaKey || e.ctrlKey) && e.altKey && !e.shiftKey && e.code === "KeyK"

export function ControlCenterGate() {
  useEffect(() => {
    const onKey = (e) => {
      if (!isHotkey(e)) return
      e.preventDefault()
      requestControl("toggle")
    }
    window.addEventListener("keydown", onKey)
    const idle = window.requestIdleCallback
      ? window.requestIdleCallback(markIntent, { timeout: 5000 })
      : window.setTimeout(markIntent, 3000)
    return () => {
      window.removeEventListener("keydown", onKey)
      if (window.cancelIdleCallback) window.cancelIdleCallback(idle)
      else window.clearTimeout(idle)
    }
  }, [])
  return (
    <Suspense
      fallback={
        <ControlButton
          onPointerEnter={markIntent}
          onFocus={onFocus}
          onBlur={onBlur}
          onClick={onClick}
        />
      }
    >
      <ControlCenter />
    </Suspense>
  )
}
