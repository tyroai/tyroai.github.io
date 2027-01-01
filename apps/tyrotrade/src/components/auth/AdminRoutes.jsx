import { lazy, Suspense } from "react"
import { RequireAdmin } from "@/components/auth/RequirePermission"
import { PageFallback } from "@/components/common/PageFallback"
import { useLocale } from "@/hooks/useLocale"

const SecurityPage = lazy(() =>
  import("@/components/security/SecurityPage").then((m) => ({ default: m.SecurityPage })),
)
const DefinitionsPage = lazy(() =>
  import("@/components/definitions/DefinitionsPage").then((m) => ({ default: m.DefinitionsPage })),
)

export function GuardedSecurity() {
  const { t } = useLocale()
  return (
    <RequireAdmin routeId="security" pageLabel={t("nav.security")}>
      <Suspense fallback={<PageFallback />}>
        <SecurityPage />
      </Suspense>
    </RequireAdmin>
  )
}

export function GuardedDefinitions() {
  const { t } = useLocale()
  return (
    <RequireAdmin routeId="definitions" pageLabel={t("nav.definitions")}>
      <Suspense fallback={<PageFallback />}>
        <DefinitionsPage />
      </Suspense>
    </RequireAdmin>
  )
}
