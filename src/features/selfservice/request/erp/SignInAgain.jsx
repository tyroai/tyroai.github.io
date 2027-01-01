import { useState } from "react"
import { HugeiconsIcon } from "@hugeicons/react"
import Loading03Icon from "@hugeicons/core-free-icons/Loading03Icon"
import Login03Icon from "@hugeicons/core-free-icons/Login03Icon"
import { useLocale } from "@/hooks/useLocale"
import { notify } from "@/lib/notify"
import { signInAgain } from "@/lib/signInAgain"

/**
 * Oturum düştüğü için gönderilemeyen talepte "Yeniden giriş yap": giriş açılır pencerede, form ve
 * fişler yerinde kalır. Girince hata penceresi kapanır (`onDone`); talep kendiliğinden gitmez,
 * kişi formdan yeniden gönderir.
 */
export function SignInAgain({ onDone, className }) {
  const { t } = useLocale()
  const [busy, setBusy] = useState(false)
  const press = async () => {
    setBusy(true)
    const ok = await signInAgain()
    setBusy(false)
    if (!ok) return
    notify.success(t("selfService.erp.error.signedIn"))
    onDone()
  }
  return (
    <button
      type="button"
      onClick={press}
      disabled={busy}
      aria-busy={busy || undefined}
      className={className}
    >
      {t("session.expired.action")}
      <HugeiconsIcon
        icon={busy ? Loading03Icon : Login03Icon}
        aria-hidden="true"
        strokeWidth={2}
        className={busy ? "animate-spin motion-reduce:animate-none" : undefined}
      />
    </button>
  )
}
