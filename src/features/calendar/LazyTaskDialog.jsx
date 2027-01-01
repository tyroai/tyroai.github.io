import { lazy, Suspense, useState } from "react"
import { loadTask } from "./taskLoader"

const TaskDialog = lazy(() => loadTask().then((m) => ({ default: m.TaskDialog })))

export function LazyTaskDialog({ target, board, onClose }) {
  const [used, setUsed] = useState(Boolean(target))
  if (target && !used) setUsed(true)
  if (!used) return null
  return (
    <Suspense fallback={null}>
      <TaskDialog target={target} board={board} onClose={onClose} />
    </Suspense>
  )
}
