import { lazy, Suspense } from "react"
import { liveReady } from "./liveIntent"

const LiveTranslateCenter = lazy(() => liveReady.then(() => import("./LiveTranslateCenter")))

export function LiveTranslateGate() {
  return (
    <Suspense fallback={null}>
      <LiveTranslateCenter />
    </Suspense>
  )
}
