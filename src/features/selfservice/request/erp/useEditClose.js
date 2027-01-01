import { useState } from "react"
import { useSelfServiceV2 } from "@/features/selfservice/v2/useSelfServiceV2"
import { encodeForm } from "@/lib/requestDrafts"

export function useEditClose({ kind, form, open, footer }) {
  const v2 = useSelfServiceV2()
  const edit = Boolean(v2) && v2.editKind === kind
  const key = edit ? JSON.stringify(encodeForm(form.snapshot())) : ""
  const [start, setStart] = useState(null)
  if (edit && open && start === null) setStart(key)
  if (!open && start !== null) setStart(null)
  return {
    edit,
    changed: edit ? start !== null && key !== start : undefined,
    save: edit ? (footer?.onSave ?? footer?.onClick ?? null) : null,
  }
}
