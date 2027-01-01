import { useEffect, useRef, useState } from "react"
import { useLocale } from "@/hooks/useLocale"
import { acceptReceipts, hasFiles } from "./acceptReceipts"

const OWN = "[data-drop-zone]"
const isTyping = (el) =>
  el?.tagName === "INPUT" || el?.tagName === "TEXTAREA" || Boolean(el?.isContentEditable)

export function useBodyDrop(onFiles, on = true, onText = null) {
  const { t } = useLocale()
  const [over, setOver] = useState(false)
  const latest = useRef(onFiles)
  const text = useRef(onText)
  useEffect(() => {
    latest.current = onFiles
    text.current = onText
  })

  useEffect(() => {
    if (!on) return undefined
    const onPaste = (e) => {
      if (e.defaultPrevented) return
      const plain = text.current && !isTyping(e.target) && e.clipboardData?.getData("text/plain")
      if (plain && text.current(plain)) {
        e.preventDefault()
        return
      }
      if (!hasFiles(e.clipboardData)) return
      if (isTyping(e.target) && e.clipboardData.getData("text/plain").trim()) return
      e.preventDefault()
      const ok = acceptReceipts(e.clipboardData.files, t)
      if (ok.length) latest.current(ok)
    }
    document.addEventListener("paste", onPaste)
    return () => document.removeEventListener("paste", onPaste)
  }, [on, t])

  useEffect(() => {
    const stop = (e) => hasFiles(e.dataTransfer) && e.preventDefault()
    document.addEventListener("dragover", stop)
    document.addEventListener("drop", stop)
    return () => {
      document.removeEventListener("dragover", stop)
      document.removeEventListener("drop", stop)
    }
  }, [])

  const handlers = {
    onDragOverCapture: (e) => setOver(hasFiles(e.dataTransfer) && !e.target.closest?.(OWN)),
    onDragOver: (e) => {
      if (e.defaultPrevented || !hasFiles(e.dataTransfer)) return
      e.preventDefault()
      e.dataTransfer.dropEffect = "copy"
    },
    onDragLeave: (e) => !e.currentTarget.contains(e.relatedTarget) && setOver(false),
    onDropCapture: () => setOver(false),
    onDrop: (e) => {
      if (e.defaultPrevented || !hasFiles(e.dataTransfer)) return
      e.preventDefault()
      const ok = acceptReceipts(e.dataTransfer.files, t)
      if (ok.length) onFiles(ok)
    },
  }
  return { over: on && over, handlers: on ? handlers : {} }
}
