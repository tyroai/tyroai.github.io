import { useState } from "react"
import { useBackToClose } from "@/hooks/useBackToClose"
import { useReturnFocus } from "@/hooks/useReturnFocus"

export function useRequestClose({ open, onClose, from, form, sub, steps, dirty }) {
  const [confirm, setConfirm] = useState(false)
  const back = useReturnFocus(() => from)

  const close = () => {
    sub.markClosed()
    setConfirm(false)
    onClose()
  }
  const guarded = () => (dirty ?? form.dirty) && !sub.sent.current
  const requestClose = () => {
    if (sub.done) return
    if (guarded()) setConfirm(true)
    else close()
  }
  useBackToClose(open, () => {
    if (sub.done) return false
    if (confirm) {
      setConfirm(false)
      return false
    }
    if (steps.step === "summary") {
      steps.back()
      return false
    }
    if (guarded()) {
      setConfirm(true)
      return false
    }
    close()
  })

  const onCloseAutoFocus = (e) => {
    if (sub.sent.current) e.preventDefault()
    back.onCloseAutoFocus(e)
  }
  const onOpenChange = (o) => !o && requestClose()
  return { back, confirm, setConfirm, close, requestClose, onOpenChange, onCloseAutoFocus }
}
