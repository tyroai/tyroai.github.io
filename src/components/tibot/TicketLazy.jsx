import { lazy, Suspense } from "react"

const TicketTipList = lazy(() => import("./TicketTipList"))
const TicketSheet = lazy(() => import("./TicketSheet").then((m) => ({ default: m.TicketSheet })))

export function TicketTipListLazy(props) {
  return (
    <Suspense fallback={null}>
      <TicketTipList {...props} />
    </Suspense>
  )
}

export function TicketSheetLazy({ row, onClose }) {
  if (!row) return null
  return (
    <Suspense fallback={null}>
      <TicketSheet row={row} onOpenChange={(o) => !o && onClose()} />
    </Suspense>
  )
}
