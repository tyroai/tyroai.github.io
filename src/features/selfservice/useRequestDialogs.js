import { useEffect } from "react"
import { onEdit, takeEdit } from "@/lib/requestEdits"
import { TABS } from "./kinds"
import { useRequestOpener } from "./useRequestOpener"
import { takeNarrated } from "@/lib/narrateHandoff"

function dayOf(value) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value ?? "")
  if (!m) return null
  const d = new Date(+m[1], +m[2] - 1, +m[3])
  return d.getMonth() === +m[2] - 1 ? d : null
}

export function useRequestDialogs({ params, setParams }) {
  const { form, setForm, delegate, setDelegate, onNew, seqRef } = useRequestOpener()

  useEffect(() => {
    const openEdit = () => {
      const edit = takeEdit()
      if (!edit) return
      setForm({
        kind: edit.kind,
        seq: ++seqRef.current,
        from: null,
        initial: edit.initial,
        origin: {
          type: "edit",
          missing: edit.missing,
          v2: edit.v2 === true,
          target: edit.target ?? null,
        },
      })
    }
    openEdit()
    return onEdit(openEdit)
  }, [setForm, seqRef])

  const wanted = params.get("new")
  const day = params.get("day")
  useEffect(() => {
    if (!wanted) return
    if (TABS.some((x) => x.id === wanted)) {
      const on = wanted === "leave" ? dayOf(day) : null
      const told = takeNarrated(wanted)
      onNew(wanted, null, told ?? (on ? { values: { start: on, end: on } } : null))
    }
    setParams(
      (prev) => {
        const next = new URLSearchParams(prev)
        next.delete("new")
        next.delete("day")
        return next
      },
      { replace: true },
    )
  }, [wanted, day, onNew, setParams])

  return { form, setForm, delegate, setDelegate, onNew }
}
