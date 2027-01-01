import { useState } from "react"
import { bumpRequestCount } from "@/hooks/useAuthorizations"
import { useLocale } from "@/hooks/useLocale"
import { DV_DUPLICATE_UPN } from "@/lib/authorizations"
import { DV_FORBIDDEN, DV_SESSION_EXPIRED } from "@/lib/dataverse"
import { causeNote } from "@/lib/causeText"
import { notify } from "@/lib/notify"

export function writeErrorKey(err) {
  if (err?.code === DV_SESSION_EXPIRED) return "authz.error.session"
  if (err?.code === DV_FORBIDDEN) return "authz.error.forbidden"
  if (err?.code === DV_DUPLICATE_UPN) return "authz.error.duplicate"
  return "authz.inbox.writeFailed"
}

export function useAuthzAction(ctx) {
  const { t } = useLocale()
  const [busy, setBusy] = useState(null)

  async function run(key, fn, { done, undo } = {}) {
    setBusy(key)
    let ok = false
    try {
      await fn()
      ok = true
      if (done) notify.success(done, undo ? { action: undo } : undefined)
    } catch (err) {
      const note = err?.code === DV_DUPLICATE_UPN ? undefined : causeNote(t, "dataverse", err)
      notify.error(t("authz.inbox.failed"), {
        description: [t(writeErrorKey(err)), note].filter(Boolean).join(" "),
      })
    }
    try {
      await ctx.reload?.()
    } finally {
      bumpRequestCount()
      setBusy(null)
    }
    return ok
  }

  return { busy, run }
}
