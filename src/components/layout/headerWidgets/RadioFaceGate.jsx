import { lazy, Suspense, useSyncExternalStore } from "react"
import { isRadioActive, subscribeRadioActive } from "@/lib/radioSignal"

const RadioTrayFace = lazy(() =>
  import("./HeaderWidgets").then((m) => ({ default: m.RadioTrayFace })),
)

export function RadioFaceGate() {
  const active = useSyncExternalStore(subscribeRadioActive, isRadioActive, isRadioActive)
  return active ? (
    <Suspense fallback={null}>
      <RadioTrayFace />
    </Suspense>
  ) : null
}
