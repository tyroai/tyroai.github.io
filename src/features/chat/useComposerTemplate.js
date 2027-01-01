import { useEffect, useRef, useState } from "react"
import { onComposerTemplate, requestFocusComposer } from "@/lib/chatBus"
import { isUntouchedPick } from "@/features/chat/lib/promptMerge"

let seq = 0

const finePointer = () =>
  typeof window !== "undefined" && window.matchMedia("(pointer: fine)").matches

const samePreset = (a, b) => JSON.stringify(a ?? null) === JSON.stringify(b ?? null)

export function useComposerTemplate({ value, onChange }) {
  const [request, setRequest] = useState(null)
  const latest = useRef({ value, onChange })
  useEffect(() => {
    latest.current = { value, onChange }
  })
  const lastPick = useRef("")

  useEffect(
    () =>
      onComposerTemplate((detail) => {
        if (!detail?.key) {
          lastPick.current = detail?.text ?? ""
          setRequest(null)
          return
        }
        const { value: draft, onChange: write } = latest.current
        const own = isUntouchedPick(draft, lastPick.current) ? "" : draft.replace(/\s+$/, "")
        if (draft) write?.("")
        lastPick.current = ""
        seq += 1
        const id = seq
        setRequest((prev) =>
          prev?.key === detail.key && samePreset(prev.preset, detail.preset)
            ? prev
            : { ...detail, id, prefix: own || prev?.prefix || "" },
        )
      }),
    [],
  )

  function close(text) {
    const prefix = request?.prefix || ""
    setRequest(null)
    lastPick.current = prefix ? "" : (text ?? "")
    const back = text != null ? compose(text) : prefix || null
    if (back != null) latest.current.onChange?.(back)
    requestAnimationFrame(() => requestFocusComposer({ selectPlaceholder: text != null }))
  }

  function compose(text) {
    const prefix = request?.prefix || ""
    return prefix
      ? `${prefix}

${text}`
      : text
  }

  function sent() {
    setRequest(null)
    lastPick.current = ""
    if (finePointer()) requestAnimationFrame(() => requestFocusComposer())
  }

  return { request, close, sent, compose }
}
