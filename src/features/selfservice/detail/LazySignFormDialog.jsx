import { lazy, Suspense } from "react"

const SignFormDialog = lazy(() =>
  import("@/features/chat/sign/SignFormDialog").then((m) => ({ default: m.SignFormDialog })),
)

export function LazySignFormDialog(props) {
  return (
    <Suspense fallback={null}>
      <SignFormDialog {...props} />
    </Suspense>
  )
}
