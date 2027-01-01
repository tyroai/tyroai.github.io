import { toast } from "sonner"
import { showResultToast } from "@/lib/refreshToast"

function show(state) {
  return (title, opts) => {
    const { description, action, duration, id } = opts ?? {}
    return showResultToast({ state, title, detail: description, action, duration, id })
  }
}

function ask(title, opts) {
  const { description, icon, confirm, cancel, duration, id } = opts ?? {}
  return showResultToast({
    state: "ask",
    title,
    detail: description,
    icon,
    action: confirm,
    secondary: cancel,
    duration,
    id,
  })
}

export const notify = {
  ask,
  success: show("success"),
  info: show("info"),
  warning: show("warning"),
  error: show("error"),
  dismiss: (id) => toast.dismiss(id),
}
