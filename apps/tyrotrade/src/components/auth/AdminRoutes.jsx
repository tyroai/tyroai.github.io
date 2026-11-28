import { lazy, Suspense } from "react"
import { RequireAdmin } from "@/components/auth/RequirePermission"
import { PageFallback } from "@/components/common/PageFallback"
import { useLocale } from "@/hooks/useLocale"

/** Güvenlik raporu TEMBEL: kütük ve politika tabloları giriş paketine girmesin (bütçe tavanda). */
const SecurityPage = lazy(() =>
  import("@/components/security/SecurityPage").then((m) => ({ default: m.SecurityPage })),
)
const DefinitionsPage = lazy(() =>
  import("@/components/definitions/DefinitionsPage").then((m) => ({ default: m.DefinitionsPage })),
)

/**
 * Yalnız yöneticiye açılan sayfaların kapıları. `RequireAdmin` izin değil yöneticilik sorar
 * (`ADMIN_ONLY_ROUTES`); kapı Suspense'in DIŞINDA olduğu için lazy chunk yetkisizde hiç inmez.
 * `t` burada, rota ağacının içinde çözülür.
 */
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

/** Tanımlar — Sabit Giderler kapsamının salt okunur görünümü, yalnız tam yönetici. */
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
