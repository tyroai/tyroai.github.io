import { useMemo } from "react"
import { useIsAppAdmin, useMyAuthorizationRow } from "@/hooks/useAuthorizations"
import { useGroupFailure, useIsInGroup } from "@/hooks/useIsInGroup"
import { readDevAppAdmin } from "@/lib/devAuth"
import { BT_GROUP_ID, sectionAccessFor } from "@/lib/sectionAccess"

/** Bu oturumun bölüm kararı: `{ state, edit, detail? }` (kural `lib/sectionAccess.ts`). */
export function useSectionAccess(app) {
  const editor = useIsInGroup(BT_GROUP_ID)
  const isAdmin = useIsAppAdmin()
  const appAdmin = readDevAppAdmin() ? true : isAdmin
  const { state: authState, row, detail } = useMyAuthorizationRow()
  // Karar "sorulamadı" ise nedeni (tablo ya da grup sorusunun neden kodu): ret değil.
  const groupFailure = useGroupFailure(BT_GROUP_ID)
  return useMemo(() => {
    const verdict = sectionAccessFor(app, { editor, appAdmin, authState, apps: row?.apps ?? [] })
    return verdict.state === "unknown"
      ? { ...verdict, detail: detail ?? groupFailure ?? null }
      : verdict
  }, [app, editor, appAdmin, authState, row, detail, groupFailure])
}
