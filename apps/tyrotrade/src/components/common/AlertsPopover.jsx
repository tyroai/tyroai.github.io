import { Suspense, lazy, useState } from "react"
import { HugeiconsIcon } from "@hugeicons/react"
import Notification01Icon from "@hugeicons/core-free-icons/Notification01Icon"
import { useMsal } from "@azure/msal-react"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { Button } from "@/components/ui/button"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { Skeleton } from "@/components/ui/skeleton"
import { useLocale } from "@/hooks/useLocale"
import { useAlertCount } from "@/hooks/useUnreadAlerts"

/**
 * Header'daki ZİL — bildirimlerin kısa hâli (2026-09-10, istek üzerine).
 *
 * Uyarılar bugüne kadar yalnız kullanıcı menüsünün İÇİNDE yaşıyordu:
 * sayaç, görmek için önce menü açılması gereken bir yerdeydi. Yenilikler
 * rozetinde bir tur önce öğrenilen kuralın aynısı — sayaç göz önünde
 * olmalı. Zil artık posta ve takvimin sağında, TYRO hapının solunda:
 * satırın üç "haber" yüzeyi yan yana ve aynı jestle açılıyor.
 *
 * ⚠️ **SAYAÇ ARTIK YALNIZ BURADA YANAR.** `NavUser`daki avatar noktası ve
 * menü satırının rakamı SİLİNDİ (istek üzerine: "sağ üstten zaten
 * erişebileceğiz"). Aynı bilgiyi iki yerde göstermek ikisini de anlamsız
 * kılar — bu kural bu depoda ikinci kez uygulanıyor.
 *
 * ⚠️ **ROZET `--warning`, `--badge` DEĞİL.** Posta ve takvim `--badge`
 * taşıyor ve zil onların kardeşi; yine de rozetin RENGİ burada bir bilgi:
 * okunmamış posta nötr bir sayaçtır, bütçe aşımı bir uyarıdır ve bu
 * ekranlarda o anlamın rengi `--warning` (`NavUser`da da öyleydi, `/notifications`
 * ve Sabit Giderler'de de öyle). Konum, boyut, yuvarlaklık ve halka posta
 * rozetiyle birebir aynı — kardeşlik BİÇİMDE, ayrım ANLAMDA. Yeni hue yok.
 *
 * ⚠️ **PANEL TEMBEL.** Header ilk boyamada çiziliyor, yani buraya doğrudan
 * import edilen her şey GİRİŞ PAKETİ demek. Zil + rozet giriş paketinde
 * (ikisi de `alertsStore`un iki `getItem`ine dayanıyor), panelin kendisi
 * (`AlertRow` + boş durumlar) yalnız tıklanınca iniyor.
 *
 * ⚠️ **ZİL HERKESE ÇİZİLİR.** Sabit Giderler'i açamayan kişide panel
 * "Uyarı üretilmiyor" der. İkinci bir kapı açmak (`canOpenRoute` ile zili
 * gizlemek) `/notifications` sayfasının herkese açık olması kararıyla
 * çelişirdi; kapı içeride, kuralın kendisinde duruyor.
 */
const AlertsPanel = lazy(() => import("@/components/alerts/AlertsPanel"))
/**
 * ⚠️ **KUTU POPOVER'IN KARDEŞİ, ÇOCUĞU DEĞİL** (2026-09-16, istek üzerine:
 * *"ayrıca burayada send mail butonunu koy"*). Panelin İÇİNE konsaydı
 * popover kapandığı anda sökülürdü — `FilePreviewDialog`te bir kez
 * ölçülmüş tuzak. Panel yalnız veriyi yukarı veriyor, kutuyu burası
 * mount ediyor ve popover kapandıktan SONRA da açık kalıyor.
 *
 * ⚠️ **TEMBEL, ÇÜNKÜ HEADER GİRİŞ PAKETİNDE.** Zil her ilk boyamada
 * çiziliyor; kutu (+ `alertsMail` + alıcı çipleri) yalnız düğmeye
 * basılınca iniyor.
 */
const AlertsMailDialog = lazy(() =>
  import("@/components/alerts/AlertsMailDialog").then((m) => ({ default: m.AlertsMailDialog })),
)

export function AlertsPopover() {
  const { t } = useLocale()
  const { accounts } = useMsal()
  const identity = accounts?.[0]?.username ?? ""
  const alertCount = useAlertCount()
  const [open, setOpen] = useState(false)
  /** Panelin yukarı verdiği veri: `{ items, period, at }` — `null` iken kutu hiç inmez. */
  const [mailPayload, setMailPayload] = useState(null)

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <Tooltip>
        <TooltipTrigger asChild>
          <PopoverTrigger asChild>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              // Ad görünen sayıyı da içerir (WCAG 2.5.3: görünen etiket adın parçası).
              aria-label={alertCount > 0 ? `${t("header.notifications")} ${alertCount > 99 ? "99+" : alertCount}` : t("header.notifications")}
              className="relative size-9 rounded-xl [&_svg]:!size-5 pointer-coarse:after:absolute pointer-coarse:after:-inset-1"
            >
              <HugeiconsIcon icon={Notification01Icon} />
              {/* ⚠️ ROZET "OKUNMAMIŞ" DEĞİL "VAR OLAN" SAYAR (2026-09-11,
                  istek üzerine: *"içinde bildirim varsa sayıyı HEP ikonun
                  üstüne yaz, mail ve takvim butonundaki gibi"*). Gerekçe ve
                  bedeli `useUnreadAlerts.js`te yazılı.
                  ⚠️ RENK YİNE `--warning`, `--badge` DEĞİL: posta sayacı nötr
                  bir rakam, bütçe aşımı bir UYARI. Kardeşlik BİÇİMDE (konum,
                  boyut, yuvarlaklık, halka birebir aynı), ayrım ANLAMDA. */}
              {alertCount > 0 && (
                <span className="absolute top-0.5 right-0.5 grid h-[0.9375rem] min-w-[0.9375rem] place-items-center rounded-full bg-warning px-1 text-[0.5625rem] font-bold leading-none text-warning-foreground ring-2 ring-background">
                  {alertCount > 99 ? "99+" : alertCount}
                </span>
              )}
            </Button>
          </PopoverTrigger>
        </TooltipTrigger>
        <TooltipContent>{t("header.notifications")}</TooltipContent>
      </Tooltip>

      <PopoverContent
        align="end"
        /* Ölçü tarifi MailPopover.jsx'te yazılı — DÖRT panel aynı reçeteyi
           paylaşır ve ayrışmamalı. */
        size="lg"
        className="flex max-h-[min(26rem,calc(100dvh-8rem))] flex-col gap-0 overflow-hidden p-0 sm:max-h-[min(36rem,calc(100dvh-5rem))]"
      >
        <Suspense
          fallback={
            <div className="space-y-3 px-4 py-5">
              {[0, 1, 2].map((i) => (
                <div key={i} className="space-y-1.5">
                  <Skeleton className="h-3 w-1/2" />
                  <Skeleton className="h-3 w-3/4" />
                </div>
              ))}
            </div>
          }
        >
          <AlertsPanel
            identity={identity}
            onClose={() => setOpen(false)}
            onSendMail={setMailPayload}
          />
        </Suspense>
      </PopoverContent>

      {mailPayload && (
        <Suspense fallback={null}>
          <AlertsMailDialog
            open
            onClose={() => setMailPayload(null)}
            items={mailPayload.items}
            period={mailPayload.period}
            at={mailPayload.at}
          />
        </Suspense>
      )}
    </Popover>
  )
}
