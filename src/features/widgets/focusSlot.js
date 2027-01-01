import { focusBoardEditEntry } from "@/lib/boardEdit"

export function focusSlot(next) {
  const scope = next.zone ? `[data-zone="${next.zone}"] ` : ""
  const el = next.id ? document.querySelector(`${scope}[data-widget-slot="${next.id}"]`) : null
  const target =
    (next.ctl && el?.querySelector(`[data-ctl="${next.ctl}"]`)) ||
    el?.querySelector('[role="toolbar"] [tabindex="0"]') ||
    el?.querySelector('[data-ctl="handle"]')
  el?.scrollIntoView({ block: "nearest" })
  if (target) target.focus({ preventScroll: true })
  else focusBoardEditEntry()
}
