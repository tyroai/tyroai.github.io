import { useEffect, useState } from "react"
import { useLocale } from "@/hooks/useLocale"
import "@/lib/i18n/selfService"
import { notify } from "@/lib/notify"
import { requestFormEdit } from "@/lib/requestEdits"
import { v2 } from "@/features/selfservice/v2/lib/v2Api"
import { gone, settleGone } from "@/features/selfservice/v2/lib/v2Recover"
import { advanceForm, expenseForm } from "@/features/selfservice/v2/lib/v2Form"
import { closeOpenRecord } from "@/features/selfservice/lib/recordClose"
import { draftToast } from "./lib/draftToast"
import { v2Failure } from "./lib/v2Failure"
import { useSelfServiceV2 } from "./useSelfServiceV2"

/**
 * Taslağın anahtarı ve yapılabilecekler (silme kuralı görevlide de: `selfServiceV2.js`). Sil ve
 * gönder ERP zaman aşımına düşerse liste yeniden okunur: kayıt çıkmışsa iş olmuş sayılır.
 */
function plan(draft) {
  const s = draft.source
  if (draft.kind === "leave") {
    const out = gone.leave(s.id)
    return {
      key: `leave-${s.id}`,
      remove: () => settleGone(() => v2.deleteLeave(s.id), out),
      // Reddedilmiş ya da iptal edilmiş izin yeniden gönderilmez: yalnız silinir.
      submit:
        s.status === "draft"
          ? () => settleGone(() => v2.submit({ kind: "leave", id: s.id }), out)
          : null,
    }
  }
  if (draft.kind === "advance")
    return {
      key: `advance-${s.number}`,
      edit: {
        kind: "advance",
        initial: advanceForm(s),
        target: { kind: "advance", number: s.number },
      },
      remove: () => settleGone(() => v2.deleteAdvance(s.number), gone.advance(s.number)),
      submit: () =>
        settleGone(() => v2.submit({ kind: "advance", number: s.number }), gone.advance(s.number)),
    }
  return {
    key: `expense-${s.number}`,
    edit: {
      kind: "expense",
      initial: expenseForm(s),
      target: { kind: "expense", number: s.number, lines: s.lines.map((l) => l.id) },
    },
    remove: () => settleGone(() => v2.deleteExpense(s.number), gone.expense(s.number)),
    // Kalemsiz masraf onaya gidemez (ERP de reddeder).
    submit: s.lines.length
      ? () =>
          settleGone(() => v2.submit({ kind: "expense", number: s.number }), gone.expense(s.number))
      : null,
  }
}

/**
 * Self Servis v2 taslağının satır ve pencere eylemleri: Düzenle (talep formu dolu açılır), Sil,
 * Onaya gönder. Sil ve gönder geri alınamaz: ilk basış düğmeyi "tekrar bas"a çevirir (4 sn);
 * ikinci basışta düğme işi sürerken "Siliniyor…" / "Gönderiliyor…" (`doing`).
 * Taslak olmayan kayıtta ya da v2 dışında `null`.
 */
export function useDraftActions(record) {
  const { t, locale } = useLocale()
  const ctx = useSelfServiceV2()
  const [armed, setArmed] = useState(null)
  // Süren iş ("delete" | "submit"): düğme basıldığı an "Siliniyor…" / "Gönderiliyor…" olur.
  const [doing, setDoing] = useState(null)
  useEffect(() => {
    if (!armed) return undefined
    const id = setTimeout(() => setArmed(null), 4000)
    return () => clearTimeout(id)
  }, [armed])
  const draft = record?.draft
  if (!ctx?.drafts || !draft) return null
  const d = ctx.drafts
  const p = plan(draft)
  const busy = d.busy === p.key

  // Kayıt listeden çıktı ya da form açılıyor: açık kayıt penceresi kapatma düğmesinin yolundan kapansın.
  const closeRecord = closeOpenRecord
  const run = async (which, job, done, after) => {
    // Metin işten önce: silinen kayıt listeden düşünce bilgisi kaybolmasın.
    const msg = draftToast(record, done, t, locale)
    setDoing(which)
    const out = await d.run(p.key, job, after)
    setDoing(null)
    if (!out.ok) {
      // Belge yok · ERP yavaş · kayıt bulunamadı · artık taslak değil: ham İngilizce cümle yerine
      // ne olduğu ve ne yapılacağı (görevli `reason` gönderir, `code`da: "HTTP 403 · obo").
      // Yoğunluk (429): hiçbir şey değişmedi; kaç saniye sonra yeniden deneneceği söylenir.
      if (out.kind === "busy")
        return notify.error(
          t("selfService.v2.error.busy", { s: Math.ceil((out.retryAfterMs ?? 30_000) / 1000) }),
        )
      const why = v2Failure(out.code, out.message)
      return notify.error(
        why
          ? t(`selfService.v2.error.${why}`)
          : t("selfService.v2.failed", { message: out.message }),
      )
    }
    notify.success(msg.title, { description: msg.description })
  }
  const confirm = (which, job, done, after) => () => {
    if (doing) return
    if (armed !== which) return setArmed(which)
    setArmed(null)
    run(which, job, done, after)
  }
  return {
    busy: busy || Boolean(doing),
    armed,
    doing,
    edit: p.edit
      ? () => {
          closeRecord()
          requestFormEdit(p.edit)
        }
      : null,
    // Silinen satır kapanarak düşer (`RecordRow`); onaya giden kayıt hemen "Onayda" (`v2Merge.ts`).
    // Silinen kaydın penceresi kapanır; onaya giden kayıt açık kalır, durumu "Onayda" olur.
    remove: confirm("delete", p.remove, "deleted", {
      gone: draft,
      id: record.id,
      done: closeRecord,
    }),
    submit: p.submit ? confirm("submit", p.submit, "submitted", { sent: record }) : null,
  }
}
