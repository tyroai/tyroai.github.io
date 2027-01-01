import { useState } from "react"
import { useIsAppAdmin } from "@/hooks/useAuthorizations"
import { delegateFor } from "@/features/selfservice/lib/delegatePolicy"
import { ERP_DIRECT, erpDirectFor } from "@/features/selfservice/lib/erpDirectPolicy"
import { createViaService } from "@/features/selfservice/lib/erpLeaveService"
import { usePrefetchUnits } from "@/features/selfservice/v2/useUnitFields"
import { useSelfServiceV2 } from "@/features/selfservice/v2/useSelfServiceV2"
import { leaveServiceFor } from "@/lib/leaveServicePolicy"
import { msalInstance } from "@/lib/msal"
import { ErpConfirm } from "./ErpConfirm"
import { useErpSubmit } from "./useErpSubmit"
import { dimensionOwner, useOwnerDimension } from "./useOwnerDimension"

const noop = () => {}
const VIA_SERVICE = new Set(["leave", "advance", "expense"])

export function useErpDirect({ kind, erp, form, flow, owners, tyro, bodyRef, title }) {
  const account = msalInstance.getActiveAccount() ?? msalInstance.getAllAccounts()[0]
  const isAppAdmin = useIsAppAdmin()
  const v2 = useSelfServiceV2()
  const [saving, setSaving] = useState(false)
  const viaService = VIA_SERVICE.has(kind) && leaveServiceFor(account?.username, isAppAdmin)
  const on =
    Boolean(erp?.alias) &&
    ((v2 && VIA_SERVICE.has(kind)) ||
      erpDirectFor(kind, account?.username, ERP_DIRECT, isAppAdmin) ||
      (kind === "advance" && viaService))
  const twoWay = Boolean(v2) && VIA_SERVICE.has(kind)
  const draft = Boolean(v2) && (!twoWay || saving)
  const onDone = erp?.onDone ?? noop
  const sub = useErpSubmit({
    kind,
    form,
    flow,
    owners,
    alias: erp?.alias ?? null,
    uploader: erp?.uploader ?? "",
    sent: tyro.sent,
    markSent: tyro.markSent,
    onDone: (k, result) => onDone(k, { ...result, draft }),
    onDenied: () => tyro.submit(),
    bodyRef,
    create: v2?.create ?? createViaService,
  })
  const waits =
    !erp?.alias &&
    erp?.pending &&
    (erpDirectFor(kind, account?.username, ERP_DIRECT, isAppAdmin) ||
      (kind === "advance" && viaService))
  const blocked = useOwnerDimension({
    enabled: on && Boolean(v2) && kind === "expense",
    owner: dimensionOwner(form, erp?.alias),
  })
  usePrefetchUnits(on && Boolean(v2) && kind === "expense")
  if (waits) return { footer: { onClick: noop, busy: true }, dialog: null, isAppAdmin }
  if (!on) return { footer: null, dialog: null, isAppAdmin }
  const busy = sub.preparing || sub.state?.phase === "writing"
  const press = (submit) => () => {
    v2.setSubmitAfter(submit)
    setSaving(!submit)
    sub.prepare()
  }
  return {
    isAppAdmin,
    blocked,
    footer: twoWay
      ? { onClick: press(true), onSave: press(false), busy, blocked: Boolean(blocked) }
      : { onClick: sub.prepare, busy, blocked: Boolean(blocked) },
    dialog: (
      <ErpConfirm
        erp={sub}
        kind={kind}
        person={erp?.person ?? null}
        delegate={delegateFor(account?.username, isAppAdmin)}
        draft={draft}
        title={title}
      />
    ),
  }
}
