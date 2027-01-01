import { lazy, Suspense, useState } from "react"

const DelegateDialog = lazy(() =>
  import("./DelegateDialog").then((m) => ({ default: m.DelegateDialog })),
)

export function LazyDelegateDialog({ open, onClose, onSaved }) {
  const [last, setLast] = useState(open)
  if (open && open !== last) setLast(open)
  if (!last) return null
  return (
    <Suspense fallback={null}>
      <DelegateDialog
        key={last.seq}
        open={Boolean(open)}
        onClose={onClose}
        onSaved={onSaved}
        from={last.from}
        initial={last.initial}
      />
    </Suspense>
  )
}
