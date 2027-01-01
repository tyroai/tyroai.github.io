import { lazy, Suspense } from "react"
import { ErrorCause } from "@/components/common/ErrorCause"
import { UNKNOWN, useAppAdminFailure } from "@/hooks/useAuthorizations"
import { useLocale } from "@/hooks/useLocale"
import { LOADERS } from "./adminLoaders"
import { Group, Row, SkeletonRows, StatusChip } from "./rows"

const SettingsPage = lazy(() => LOADERS.catalog().then((m) => ({ default: m.SettingsPage })))
const MascotStudioCard = lazy(() => LOADERS.orb().then((m) => ({ default: m.MascotStudioCard })))

function Loading() {
  return (
    <Group>
      <SkeletonRows count={4} />
    </Group>
  )
}

export function AdminSection({ id, adminVerdict }) {
  const { t } = useLocale()
  const failure = useAppAdminFailure()
  if (adminVerdict === UNKNOWN) {
    return (
      <Group footer={t("profile.manage.unknownHint")}>
        <Row label={t("profile.manage")}>
          <StatusChip tone="warning">{t("profile.adminUnknown")}</StatusChip>
        </Row>
        {failure ? (
          <div className="px-4 pb-3">
            <ErrorCause detail={failure} className="mt-0" />
          </div>
        ) : null}
      </Group>
    )
  }
  if (adminVerdict !== true) return <Loading />
  return (
    <Suspense fallback={<Loading />}>
      {id === "catalog" ? <SettingsPage embedded /> : <MascotStudioCard />}
    </Suspense>
  )
}
