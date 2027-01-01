import { useState } from "react"
import { HugeiconsIcon } from "@hugeicons/react"
import Notification03Icon from "@hugeicons/core-free-icons/Notification03Icon"
import Cancel01Icon from "@hugeicons/core-free-icons/Cancel01Icon"
import Settings02Icon from "@hugeicons/core-free-icons/Settings02Icon"
import { notify } from "@/lib/notify"
import {
  getPermission,
  notificationsSupported,
  requestNotificationPermission,
  showNotification,
} from "@/lib/notify/browserNotify"
import { osNotificationSettings } from "@/lib/notify/osSettings"
import { useLocale } from "@/hooks/useLocale"
import { cn } from "@/lib/utils"

const DISMISS_KEY = "tyro-notify-optin-dismissed"

export function NotifyOptIn({ visible }) {
  const { t } = useLocale()
  const [dismissed, setDismissed] = useState(
    () => typeof window !== "undefined" && !!localStorage.getItem(DISMISS_KEY),
  )
  const [permission, setPermission] = useState(getPermission)
  const [step, setStep] = useState("offer")

  const os = osNotificationSettings()

  function remember() {
    try {
      localStorage.setItem(DISMISS_KEY, "1")
    } catch {
    }
    setDismissed(true)
  }

  async function handleAllow() {
    const result = await requestNotificationPermission()
    setPermission(result)
    if (result === "denied") {
      remember()
      notify.info(t("chat.notify.blocked", "Tarayıcı bildirimleri engelledi."))
      return
    }
    if (result !== "granted") return

    const shown = await showNotification({
      title: t("chat.notify.confirmTitle", "Bildirimler açıldı"),
      body: t("chat.notify.confirmBody", "Yanıtınız hazır olduğunda böyle haber vereceğiz."),
      tag: "tyro-notify-confirm",
      urgent: true,
    })
    setStep(shown ? "verify" : "help")
  }

  const eligible = visible && !dismissed && notificationsSupported()
  const shouldShow = eligible && (permission === "default" || step !== "offer")
  if (!shouldShow) return null

  return (
    <div className="mb-2 rounded-xl border border-brand/25 bg-brand/5 px-3 py-2">
      {step === "offer" && (
        <div className="flex items-center gap-2">
          <HugeiconsIcon
            icon={Notification03Icon}
            className="size-4 shrink-0 text-brand"
            strokeWidth={1.8}
          />
          <span className="min-w-0 flex-1 text-xs leading-snug text-foreground/80">
            {t(
              "chat.notify.prompt",
              "Yanıt gelince haber verelim mi? Başka sekmedeyken de bildirim alırsınız.",
            )}
          </span>
          <button
            type="button"
            onClick={handleAllow}
            className="shrink-0 rounded-full bg-brand-fill-deep px-2.5 py-1 text-[0.6875rem] font-semibold text-white transition hover:opacity-90 active:scale-95"
          >
            {t("chat.notify.allow", "İzin ver")}
          </button>
          <button
            type="button"
            onClick={remember}
            aria-label={t("chat.notify.dismiss", "Şimdi değil")}
            title={t("chat.notify.dismiss", "Şimdi değil")}
            className="grid size-6 shrink-0 place-items-center rounded-md text-muted-foreground transition hover:bg-foreground/5 hover:text-foreground relative pointer-coarse:after:absolute pointer-coarse:after:-inset-2"
          >
            <HugeiconsIcon icon={Cancel01Icon} className="size-3.5" strokeWidth={2} />
          </button>
        </div>
      )}

      {step === "verify" && (
        <div className="flex items-center gap-2">
          <HugeiconsIcon
            icon={Notification03Icon}
            className="size-4 shrink-0 text-brand"
            strokeWidth={1.8}
          />
          <span className="min-w-0 flex-1 text-xs leading-snug text-foreground/80">
            {t("chat.notify.verify.q", "Deneme bildirimi gönderdik — ekranınızda göründü mü?")}
          </span>
          <button
            type="button"
            onClick={() => {
              remember()
              notify.success(t("chat.notify.enabled", "Bildirimler açıldı"))
            }}
            className="shrink-0 rounded-full bg-brand-fill-deep px-2.5 py-1 text-[0.6875rem] font-semibold text-white transition hover:opacity-90 active:scale-95"
          >
            {t("chat.notify.verify.yes", "Göründü")}
          </button>
          <button
            type="button"
            onClick={() => setStep("help")}
            className="shrink-0 rounded-full border border-border px-2.5 py-1 text-[0.6875rem] font-medium transition hover:bg-foreground/5"
          >
            {t("chat.notify.verify.no", "Görünmedi")}
          </button>
        </div>
      )}

      {step === "help" && (
        <div className="space-y-2">
          <p className="text-xs leading-relaxed text-foreground/80">
            {t(
              os.hintKey,
              "İşletim sisteminizin bildirim ayarlarından tarayıcınıza izin verildiğinden emin olun.",
            )}
          </p>
          <div className="flex flex-wrap items-center gap-2">
            {os.url && (
              <a
                href={os.url}
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-full bg-brand-fill-deep px-2.5 py-1",
                  "text-[0.6875rem] font-semibold text-white transition hover:opacity-90",
                )}
              >
                <HugeiconsIcon icon={Settings02Icon} className="size-3.5" strokeWidth={2} />
                {t("chat.notify.help.open", "Bildirim ayarlarını aç")}
              </a>
            )}
            <button
              type="button"
              onClick={remember}
              className="bg-muted rounded-full px-2.5 py-1 text-[0.6875rem] font-medium transition hover:bg-accent"
            >
              {t("chat.notify.help.done", "Tamam")}
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
