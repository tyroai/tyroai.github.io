import { lazy, Suspense, useEffect, useState } from "react"

const load = () => import("./spotlight/Spotlight")
const Spotlight = lazy(() => load().then((m) => ({ default: m.Spotlight })))

export function CommandPalette(props) {
  const [used, setUsed] = useState(props.open)
  if (props.open && !used) setUsed(true)
  useEffect(() => {
    const idle = window.requestIdleCallback ?? ((fn) => setTimeout(fn, 1500))
    const cancel = window.cancelIdleCallback ?? clearTimeout
    const id = idle(() => load().catch(() => {}))
    return () => cancel(id)
  }, [])
  if (!used) return null
  return (
    <Suspense fallback={null}>
      <Spotlight {...props} />
    </Suspense>
  )
}
