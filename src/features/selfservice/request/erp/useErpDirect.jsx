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

/**
 * Talep formunun "Gönder"inin ERP yolu, tek yerden: kişi ve form politikaya uyuyorsa birincil
 * düğmenin işi (`footer`: `{ onClick, busy }`, `RequestFooter`ın `erp`i) ve yazım/sonuç penceresi
 * (`dialog`); uymuyorsa ikisi de `null` — "Gönder" talebi TYRO'ya yollar. `isAppAdmin`: başlıktaki
 * "TYRO'ya gönder" simgesi yalnız uygulama yöneticisinde. `tyro`: formun TYRO gönderimi
 * (`useRequestSubmit`) — "gönderildi" işareti onda; ERP "yetkin yok" derse talep onunla gider.
 * `erp`: sayfanın verdiği `{ alias, uploader, onDone, person }` (kişinin ERP adresi bilinmiyorsa
 * yol kapalı).
 */
export function useErpDirect({ kind, erp, form, flow, owners, tyro, bodyRef, title }) {
  const account = msalInstance.getActiveAccount() ?? msalInstance.getAllAccounts()[0]
  const isAppAdmin = useIsAppAdmin()
  // Self Servis v2: izin, avans ve masraf yeni ERP entity'lerine taslak (`v2Writer.ts`).
  const v2 = useSelfServiceV2()
  // v2'de son basılan Kaydet mi (sonuç penceresi "taslak kaydedildi" der).
  const [saving, setSaving] = useState(false)
  // Görevli kullanılan kişide izin, avans ve masraf görevliden. Avansı Dataverse yazamıyor (numara
  // alanı); görevli onu F&O'ya yazar — bu kişide avansın "Gönder"i de ERP yolunda.
  const viaService = VIA_SERVICE.has(kind) && leaveServiceFor(account?.username, isAppAdmin)
  const on =
    Boolean(erp?.alias) &&
    ((v2 && VIA_SERVICE.has(kind)) ||
      erpDirectFor(kind, account?.username, ERP_DIRECT, isAppAdmin) ||
      (kind === "advance" && viaService))
  // v2 izin, avans ve masrafı: Onaya gönder (birincil) ve yanında Kaydet — taslak "Gönderilmedi" kalır.
  const twoWay = Boolean(v2) && VIA_SERVICE.has(kind)
  // Yazılan kayıt taslak mı kaldı (Kaydet): bildirim ona göre.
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
    // İzin, avans ve masraf talebi Self Servis görevlisinden (ADR 0014); doğrudan yazım yok.
    create: v2?.create ?? createViaService,
  })
  // Kayıtlar yolda (form beklemeden açıldı): kişinin ERP bilgisi gelene dek gönder "hazırlanıyor" —
  // erken basış talebi sohbete düşürmez; veri gelince düğme kendi yoluna geçer.
  const waits =
    !erp?.alias &&
    erp?.pending &&
    (erpDirectFor(kind, account?.username, ERP_DIRECT, isAppAdmin) ||
      (kind === "advance" && viaService))
  // v2 masrafı: sahibin ERP boyutu form açılınca denetlenir; eksikse uyarı baştan, Kaydet kapalı.
  const blocked = useOwnerDimension({
    enabled: on && Boolean(v2) && kind === "expense",
    owner: dimensionOwner(form, erp?.alias),
  })
  // Ayrıntıdaki merkez / departman listesi şimdiden yola çıksın (açılınca beklenmesin).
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
