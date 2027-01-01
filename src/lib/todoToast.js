import { causeText, withCause } from "@/lib/causeText"
import { notify } from "@/lib/notify"

export function failToast(t, res, key = "todo.saveFailed") {
  notify.error(t(key), { description: withCause("", causeText(t, res?.detail)) || undefined })
}
