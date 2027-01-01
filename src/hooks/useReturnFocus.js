import { useRef } from "react"

const OPEN_DIALOG = "[role=dialog][data-state=open],[role=alertdialog][data-state=open]"
const focusable = (el) => el instanceof HTMLElement && el.isConnected && el !== document.body

export function useReturnFocus(target, fallback) {
  const opener = useRef(null)
  const onOpenAutoFocus = () => {
    opener.current = document.activeElement
  }
  const onCloseAutoFocus = (e) => {
    const el = [target?.(), opener.current, fallback?.()].find(focusable)
    opener.current = null
    if (e.defaultPrevented || !el) return
    const open = document.querySelectorAll(OPEN_DIALOG)
    if ([...open].some((d) => !d.contains(el))) return
    e.preventDefault()
    el.focus({ preventScroll: true })
  }
  return { onOpenAutoFocus, onCloseAutoFocus }
}
