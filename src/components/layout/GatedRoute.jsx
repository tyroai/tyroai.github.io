import { Suspense } from "react"
import { Navigate } from "react-router-dom"

/**
 * Kitlesi daraltılmış sayfanın rota kapısı (`lib/pageAccess`): izin varsa tembel sayfa, cevap
 * yoldaysa hiçbir şey (yönlendirme yok), yoksa kişinin düşeceği sayfa (`access.home`).
 */
export function GatedRoute({ allow, wait, home, children }) {
  if (allow) return <Suspense fallback={null}>{children}</Suspense>
  return wait ? null : <Navigate to={home} replace />
}
