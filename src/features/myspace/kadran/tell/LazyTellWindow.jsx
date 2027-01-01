import { lazy, Suspense } from "react"

const TellWindow = lazy(() => import("./TellWindow"))

export function LazyTellWindow(props) {
  return (
    <Suspense fallback={null}>
      <TellWindow {...props} />
    </Suspense>
  )
}
