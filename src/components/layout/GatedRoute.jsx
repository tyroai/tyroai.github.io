import { Suspense } from "react"
import { Navigate } from "react-router-dom"

export function GatedRoute({ allow, wait, home, children }) {
  if (allow) return <Suspense fallback={null}>{children}</Suspense>
  return wait ? null : <Navigate to={home} replace />
}
