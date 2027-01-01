import { lazy, Suspense } from "react"

const WelcomeDrawer = lazy(() => import("./WelcomeDrawer"))

export function WelcomeLazy(props) {
  return (
    <Suspense fallback={null}>
      <WelcomeDrawer {...props} />
    </Suspense>
  )
}
