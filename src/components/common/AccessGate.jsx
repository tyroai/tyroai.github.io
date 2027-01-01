import { useState } from "react"
import { useNavigate } from "react-router-dom"
import { HugeiconsIcon } from "@hugeicons/react"
import LockKeyIcon from "@hugeicons/core-free-icons/LockKeyIcon"
import { ErrorCause } from "@/components/common/ErrorCause"
import { Button } from "@/components/ui/button"
import { useLocale } from "@/hooks/useLocale"
import { createRequest } from "@/lib/authorizations"
import { causeNote } from "@/lib/causeText"
import { isMsalConfigured, msalInstance } from "@/lib/msal"
import { notify } from "@/lib/notify"
import { returnPath } from "@/lib/sections"

/**
 * Bölümün kapısı: yetkisiz ya da yetkisi okunamayan kişiye ret değil, bir sonraki adım. `app`: yetki
 * talebinin yazılacağı uygulama adı. `text(key)`: title · body · unknownTitle · unknownBody · back · retry ·
 * request · sent.
 */
export function AccessGate({ app, state, detail, text }) {
  const { t } = useLocale()
  const navigate = useNavigate()
  const [busy, setBusy] = useState(false)
  const [sent, setSent] = useState(false)
  const unknown = state === "unknown"

  async function request() {
    const upn = isMsalConfigured ? (msalInstance.getActiveAccount()?.username ?? null) : null
    if (!upn || busy) return
    setBusy(true)
    try {
      const { created } = await createRequest(upn, app, "")
      setSent(true)
      notify.success(created ? t("lock.requested") : t("lock.alreadyRequested"))
    } catch (err) {
      notify.error(t("lock.requestFailed"), { description: causeNote(t, "dataverse", err) })
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="flex h-full items-center justify-center px-4 py-16">
      <div className="flex max-w-md flex-col items-center gap-4 text-center">
        <span className="grid size-12 place-items-center rounded-2xl bg-muted text-muted-foreground">
          <HugeiconsIcon icon={LockKeyIcon} className="size-6" strokeWidth={1.7} />
        </span>
        <h1 className="text-xl font-semibold tracking-tight">
          {text(unknown ? "unknownTitle" : "title")}
        </h1>
        <p className="text-sm text-muted-foreground">{text(unknown ? "unknownBody" : "body")}</p>
        {unknown && <ErrorCause detail={detail} className="mt-0" />}
        <div className="flex flex-wrap justify-center gap-2">
          <Button variant="outline" onClick={() => navigate(returnPath())}>
            {text("back")}
          </Button>
          {unknown ? (
            <Button onClick={() => window.location.reload()}>{text("retry")}</Button>
          ) : (
            <Button
              onClick={request}
              disabled={busy || sent}
              className="bg-brand-fill-deep text-brand-on-brand hover:bg-brand-fill-deep"
            >
              {text(sent ? "sent" : "request")}
            </Button>
          )}
        </div>
      </div>
    </div>
  )
}
