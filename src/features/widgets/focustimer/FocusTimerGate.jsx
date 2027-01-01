import { lazy, Suspense } from "react"
import { useFocusTimer } from "@/lib/focusTimer"

const FocusTimerAlarm = lazy(() => import("./FocusTimerAlarm"))

export function FocusTimerGate() {
  const timer = useFocusTimer()
  return timer.endsAt || timer.doneAt ? (
    <Suspense fallback={null}>
      <FocusTimerAlarm />
    </Suspense>
  ) : null
}
