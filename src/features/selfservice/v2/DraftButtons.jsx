import Delete02Icon from "@hugeicons/core-free-icons/Delete02Icon"
import Loading03Icon from "@hugeicons/core-free-icons/Loading03Icon"
import PencilEdit02Icon from "@hugeicons/core-free-icons/PencilEdit02Icon"
import SentIcon from "@hugeicons/core-free-icons/SentIcon"
import { useLocale } from "@/hooks/useLocale"
import "@/lib/i18n/selfService"

/**
 * Taslağın düğmeleri, satırın ve pencerenin kendi düğme biçimiyle (`Icon`, `Primary` çağırandan):
 * Düzenle ve Sil ikincil (PC'de yazılı, Sil kırmızı), Onaya gönder tek birincil eylem — Mail
 * gönder'in yerinde. Sil'in ilk basışı düğmeyi yazılı "tekrar bas"a çevirir (`armed`); ikinci
 * basışta aynı düğme iş bitene dek dönen simgeli "Siliniyor…" / "Gönderiliyor…" olur (`doing`).
 */
export function DraftButtons({ actions: a, Icon, Primary }) {
  const { t } = useLocale()
  const deleting = a.doing === "delete"
  const sending = a.doing === "submit"
  const confirmDelete = a.armed === "delete" || deleting
  const submitLabel = sending
    ? "selfService.v2.submitting"
    : a.armed === "submit"
      ? "selfService.v2.confirmSubmit"
      : "selfService.v2.submit"
  return (
    <>
      {a.edit && (
        <Icon
          icon={PencilEdit02Icon}
          label={t("selfService.v2.edit")}
          onClick={a.edit}
          disabled={a.busy}
        />
      )}
      {confirmDelete ? (
        <Primary
          icon={deleting ? Loading03Icon : Delete02Icon}
          label={t(deleting ? "selfService.v2.deleting" : "selfService.v2.confirmDelete")}
          onClick={a.remove}
          disabled={a.busy}
          busy={deleting}
          danger
        />
      ) : (
        <Icon
          icon={Delete02Icon}
          label={t("selfService.v2.delete")}
          onClick={a.remove}
          disabled={a.busy}
          danger
        />
      )}
      {a.submit && !confirmDelete && (
        <Primary
          icon={sending ? Loading03Icon : SentIcon}
          label={t(submitLabel)}
          onClick={a.submit}
          disabled={a.busy}
          busy={sending}
        />
      )}
    </>
  )
}
