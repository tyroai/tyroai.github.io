import { lazy, Suspense } from "react"
import { TRAY_LIVE } from "../trayIcon"

const FACES = Object.fromEntries(Object.entries(TRAY_LIVE).map(([id, load]) => [id, lazy(load)]))

export function LiveCapsule({ id, bare = false, children = null }) {
  const Face = FACES[id]
  if (!Face) return children
  return (
    <Suspense fallback={children}>
      <Face bare={bare}>{children}</Face>
    </Suspense>
  )
}
