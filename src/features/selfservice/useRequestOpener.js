import { useCallback, useRef, useState } from "react"
import { loadDraft } from "@/lib/requestDrafts"

export function useRequestOpener() {
  const [form, setForm] = useState(null)
  const [delegate, setDelegate] = useState(null)
  const seqRef = useRef(0)

  const onNew = useCallback((kind, from = null, preset = null) => {
    const seq = ++seqRef.current
    if (kind === "delegate") {
      setDelegate({ seq, from, initial: preset?.values ?? null })
      return
    }
    if (preset) {
      setForm({
        kind,
        seq,
        from,
        initial: { values: preset.values, rows: preset.rows, head: preset.head },
        origin: preset.text ? { type: "narrate", text: preset.text } : null,
      })
      return
    }
    const draft = loadDraft(kind)
    setForm({
      kind,
      seq,
      from,
      initial: draft?.initial ?? null,
      origin: draft ? { type: "draft", at: draft.at, missing: draft.missing } : null,
    })
  }, [])

  return { form, setForm, delegate, setDelegate, onNew, seqRef }
}
