import { lazy, Suspense } from "react"
import { useBoardEditing } from "@/lib/boardEdit"
import { useHeaderWidgets } from "./headerStore"

const HeaderWidgets = lazy(() => import("./HeaderWidgets"))

export function HeaderWidgetsGate({ free }) {
  const { items } = useHeaderWidgets()
  const editing = useBoardEditing()
  if (!items.length && !editing) return null
  return (
    <Suspense fallback={null}>
      <HeaderWidgets free={free} editing={editing} />
    </Suspense>
  )
}
