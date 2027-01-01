import "@/lib/i18n/tour"
import { Suspense, lazy, useEffect } from "react"
import { TOURS } from "./tours"
import { releaseTour, useTourTrigger } from "./useTourTrigger"

const TourRun = lazy(() =>
  import("./TourRun").then((m) => ({ default: m.TourRun })).catch(() => ({ default: () => null })),
)

export function Tour({ id, page = false, when = true }) {
  const def = TOURS[id]
  const [run, close] = useTourTrigger(id, def, { when, page })
  useEffect(() => () => releaseTour(id), [id])
  if (!run || !when) return null
  return (
    <Suspense fallback={null}>
      <TourRun key={run.replay ? "replay" : "auto"} id={id} run={run} onClose={close} />
    </Suspense>
  )
}
