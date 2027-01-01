import { useCallback, useEffect, useRef } from "react"
import { clearDraft, encodeForm, saveDraft } from "@/lib/requestDrafts"

const DELAY = 500

export function useDraftAutosave({ kind, form, active, sent }) {
  const latest = useRef(null)
  useEffect(() => {
    latest.current = { form, receipts: kind === "expense" ? form.expense.receipts : [] }
  })

  const flush = useCallback(() => {
    const now = latest.current
    if (!now || sent.current) return
    if (now.form.dirty) saveDraft(kind, now.form.snapshot(), now.receipts)
    else clearDraft(kind)
  }, [kind, sent])

  const receipts = kind === "expense" ? form.expense.receipts : []
  const key = `${JSON.stringify(encodeForm(form.snapshot()))}|${receipts.map((r) => `${r.id}:${r.rotate}`).join(",")}`
  useEffect(() => {
    if (!active) return undefined
    const id = setTimeout(flush, DELAY)
    return () => clearTimeout(id)
  }, [key, active, flush])

  useEffect(() => {
    if (!active) return undefined
    window.addEventListener("pagehide", flush)
    return () => window.removeEventListener("pagehide", flush)
  }, [active, flush])

  return flush
}
