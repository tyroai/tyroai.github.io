import { HugeiconsIcon } from "@hugeicons/react"
import AddSquareIcon from "@hugeicons/core-free-icons/AddSquareIcon"
import Share03Icon from "@hugeicons/core-free-icons/Share03Icon"
import { TyroLogo } from "@/components/brand/TyroLogo"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { useLocale } from "@/hooks/useLocale"
import { usePwaInstall } from "@/hooks/usePwaInstall"
import { setInstallGuide } from "@/lib/pwaInstall"

const STEPS = [
  { icon: Share03Icon, title: "pwa.ios.step1", hint: "pwa.ios.step1Hint" },
  { icon: AddSquareIcon, title: "pwa.ios.step2", hint: "pwa.ios.step2Hint" },
]

/**
 * iPhone/iPad Safari'nin kurulum tarifi: Safari sayfaya kurulum penceresi açtırmıyor, kişi
 * Paylaş › Ana Ekrana Ekle'yi kendisi seçer. İki adım, Safari'deki simgelerin biçimiyle. Kabukta
 * tek örnek (`DashboardLayout`, yalnız iPhone/iPad Safari'de iner); kullanıcı menüsü ve Yardım
 * `setInstallGuide(true)` ile açar.
 */
export default function IosInstallGuide() {
  const { t } = useLocale()
  const { guide } = usePwaInstall()
  const close = () => setInstallGuide(false)

  return (
    <Dialog open={guide} onOpenChange={(open) => !open && close()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{t("pwa.ios.title")}</DialogTitle>
          <DialogDescription className="flex items-center gap-3 pt-1 text-start">
            <TyroLogo size={40} className="size-10 shrink-0" aria-hidden="true" />
            <span>{t("pwa.ios.body")}</span>
          </DialogDescription>
        </DialogHeader>
        <ol className="flex flex-col gap-2">
          {STEPS.map((step, i) => (
            <li key={step.title} className="flex items-center gap-3 rounded-2xl bg-muted/60 p-3">
              <span className="relative grid size-11 shrink-0 place-items-center rounded-xl bg-card text-foreground shadow-sm ring-1 ring-foreground/5">
                <HugeiconsIcon icon={step.icon} className="size-5" strokeWidth={1.8} />
                <span className="absolute -start-1.5 -top-1.5 grid size-5 place-items-center rounded-full bg-gradient-to-br from-brand-from via-brand-via to-brand-to text-[0.625rem] font-bold text-white">
                  {i + 1}
                </span>
              </span>
              <span className="flex min-w-0 flex-col">
                <span className="text-[0.875rem] font-semibold leading-snug">{t(step.title)}</span>
                <span className="text-[0.75rem] leading-snug text-muted-foreground">
                  {t(step.hint)}
                </span>
              </span>
            </li>
          ))}
        </ol>
        <DialogFooter>
          <button
            type="button"
            onClick={close}
            className="h-11 w-full rounded-xl bg-gradient-to-br from-brand-from via-brand-via to-brand-to text-[0.875rem] font-semibold text-white transition hover:brightness-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/50"
          >
            {t("pwa.ios.done")}
          </button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
