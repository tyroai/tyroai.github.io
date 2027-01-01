import { useCallback, useState } from "react"
import { useLocale } from "@/hooks/useLocale"
import { notify } from "@/lib/notify"
import { countText } from "../kinds"
import { Composer } from "./Composer"

/**
 * İşlem akışı: eylem seçilince karar kartı (`Composer`) açılır — yorum (reddetme ve değişiklik
 * istemede zorunlu), yönlendirmede kişi. Onaylanınca kart iş bitene dek açık kalır, düğmesi
 * dönen simgeyle "Onaylanıyor…" der (Self Servis'in Onaya gönder · Sil düğmeleri gibi); bitince
 * kapanır, tek bildirim (kaç talep, kimlerin), başarısız olan varsa ayrı hata bildirimi ve satırı
 * yerinde kalır. `onDone(ids)`: seçimden ve açık pencereden düşürmek için.
 */
export function useActionFlow(list, { onDone } = {}) {
  const { t, locale } = useLocale()
  const [draft, setDraft] = useState(null)
  const [busy, setBusy] = useState(false)

  const start = useCallback((targets, action) => {
    if (targets.length) setDraft({ targets, action, key: Date.now() })
  }, [])

  const submit = useCallback(
    async ({ comment, target }) => {
      if (!draft || busy) return
      const { targets, action } = draft
      setBusy(true)
      let result
      try {
        result = await list.act(targets, action, { comment, target: target?.address })
      } finally {
        setBusy(false)
        setDraft(null)
      }
      if (result.done.length) {
        const names = [...new Set(result.done.map((d) => d.originator.name))]
        notify.success(
          result.done.length === 1
            ? t(`approvals.done.${action}`)
            : t(`approvals.doneMany.${action}`, { n: result.done.length }),
          {
            description: [
              names.slice(0, 3).join(", ") + (names.length > 3 ? ` +${names.length - 3}` : ""),
              target?.name && t("approvals.done.to", { name: target.name }),
            ]
              .filter(Boolean)
              .join(" · "),
          },
        )
        onDone?.(result.done.map((d) => d.id))
      }
      if (result.failed.length) {
        const first = result.failed[0]
        notify.error(countText(t, locale, "approvals.failed", result.failed.length), {
          description: first.gone
            ? t("approvals.closed.body")
            : first.message || t("approvals.failedReason"),
        })
      }
    },
    [draft, busy, list, t, locale, onDone],
  )

  const cancel = useCallback(() => !busy && setDraft(null), [busy])
  const composer = <Composer draft={draft} busy={busy} onCancel={cancel} onSubmit={submit} />
  return { start, composer }
}
