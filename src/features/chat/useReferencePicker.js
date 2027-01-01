import { useLayoutEffect, useRef, useState } from "react"

const MAX_REF_QUERY = 32

function caretOf(ta, value) {
  return ta?.selectionStart ?? value.length
}

export function useReferencePicker({ value, onChange, taRef, disabled, listening }) {
  const [refAt, setRefAt] = useState(null)
  const pickerRef = useRef(null)
  const dismissedRef = useRef(null)
  const [refFromButton, setRefFromButton] = useState(false)
  const [activeOption, setActiveOption] = useState(null)
  const caretRef = useRef(null)

  const [refQuery, setRefQuery] = useState("")
  const pickerOpen = refAt != null && !listening

  useLayoutEffect(() => {
    const pos = caretRef.current
    if (pos == null) return
    caretRef.current = null
    const ta = taRef.current
    if (!ta) return
    ta.focus()
    try {
      ta.setSelectionRange(pos, pos)
    } catch {
    }
  }, [value, taRef])

  function syncPicker(text, caret) {
    if (disabled || listening) return closePicker(false)
    if (dismissedRef.current != null && text[dismissedRef.current] !== "/") {
      dismissedRef.current = null
    }
    if (refAt == null) {
      const prev = text[caret - 1]
      if (prev !== "/") return
      if (dismissedRef.current === caret - 1) return
      const before = text[caret - 2]
      if (before !== undefined && !/\s/.test(before)) return
      dismissedRef.current = null
      setRefFromButton(false)
      setRefQuery("")
      return setRefAt(caret - 1)
    }
    if (text[refAt] !== "/" || caret <= refAt) return closePicker(false)
    const q = text.slice(refAt + 1, caret)
    if (q.includes("\n") || q.length > MAX_REF_QUERY) return closePicker(false)
    if (q === " ") return closePicker(false)
    setRefQuery(q)
  }

  function closePicker(dismiss = true) {
    const at = refAt
    const undoSlash = refFromButton && refQuery === "" && at != null && value[at] === "/"
    if (dismiss && at != null && !undoSlash) dismissedRef.current = at
    setRefAt(null)
    setRefQuery("")
    if (undoSlash) {
      caretRef.current = at
      dismissedRef.current = null
      onChange?.(value.slice(0, at) + value.slice(at + 1))
    }
    if (document.activeElement?.closest?.("[data-ref-layer]")) taRef.current?.focus()
  }

  function insertReference(row) {
    if (refAt == null) return
    const end = refAt + 1 + refQuery.length
    const head = value.slice(0, refAt)
    const tail = value.slice(end)
    const glue = head && !/\s$/.test(head) ? " " : ""
    const text = `${glue}${row.token} `
    caretRef.current = (head + text).length
    dismissedRef.current = null
    onChange?.(head + text + tail)
    setRefAt(null)
  }

  function toggleFromButton() {
    if (pickerOpen) {
      closePicker()
      return
    }
    const caret = caretOf(taRef.current, value)
    const head = value.slice(0, caret)
    const glue = head && !/\s$/.test(head) ? " " : ""
    caretRef.current = head.length + glue.length + 1
    dismissedRef.current = null
    setRefFromButton(true)
    setRefQuery("")
    onChange?.(`${head}${glue}/${value.slice(caret)}`)
    setRefAt(head.length + glue.length)
  }

  return {
    pickerOpen,
    pickerRef,
    refQuery,
    refFromButton,
    activeOption,
    setActiveOption,
    syncPicker,
    closePicker,
    insertReference,
    toggleFromButton,
    reset: () => setRefAt(null),
  }
}
