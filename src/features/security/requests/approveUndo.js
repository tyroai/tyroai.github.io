import {
  fetchAuthorizationFor,
  setRequestCompleted,
  updateAuthorizedApps,
} from "@/lib/authorizations"
import { findRow } from "../apps/appIndex"

export function hadAppBefore(rows, { upn, app }) {
  const row = findRow(rows, upn)
  return !!row && (row.apps ?? []).includes(app)
}

export async function undoApproval({ upn, app, requestId }, had) {
  if (!had) {
    const row = await fetchAuthorizationFor(upn)
    if (row)
      await updateAuthorizedApps(
        row.id,
        row.apps.filter((a) => a !== app),
      )
  }
  await setRequestCompleted(requestId, false)
}
