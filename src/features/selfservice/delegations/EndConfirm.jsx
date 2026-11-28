import { AlertDialog } from "radix-ui"
import { HugeiconsIcon } from "@hugeicons/react"
import UserRemove01Icon from "@hugeicons/core-free-icons/UserRemove01Icon"
import { useLocale } from "@/hooks/useLocale"
import { cn } from "@/lib/utils"
import { StateDetail } from "../StateDetail"
import { range } from "../kinds"

// Sohbet rıhtımı Escape'i pencerede dinliyor: onayı kapatan Escape rıhtımı kapatmasın.
const keepEscape = (e) => e.stopPropagation()
const BUTTON =
  "inline-flex h-11 items-center justify-center gap-2 whitespace-nowrap rounded-full px-4 text-[0.875rem] font-semibold transition min-[400px]:flex-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40 focus-visible:ring-offset-2 focus-visible:ring-offset-popover pointer-coarse:h-12 disabled:opacity-60 [&_svg]:size-[1.125rem] [&_svg]:shrink-0"

const initials = (name) =>
  String(name ?? "")
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0]?.toLocaleUpperCase("tr") ?? "")
    .join("")

/**
 * Temsilciliği sonlandırma onayı (uyarı penceresi): soru başlığı, kime ve hangi tarihler özet
 * kartında, sonuç tek cümle. Düğmeler: Vazgeç gri (solda; telefonda altta) · Sonlandır dolu kırmızı
 * (sağda; telefonda üstte) — eylemin adı fiil, "Kapat" pencereyi kapatmakla karışıyordu (ürün
 * sahibi). İlk odak Vazgeç (yıkıcı olmayan). Yazım sürerken pencere kapanmaz, düğme döner; ERP
 * reddederse neden ve kod pencerede.
 */
export function EndConfirm({ end, name }) {
  const { t, locale } = useLocale()
  const item = end.target
  return (
    <AlertDialog.Root open={Boolean(item)} onOpenChange={(o) => !o && end.cancel()}>
      <AlertDialog.Portal>
        <AlertDialog.Overlay className="fixed inset-0 z-[60] bg-black/30 backdrop-blur-[2px] data-open:animate-in data-open:fade-in-0 data-closed:animate-out data-closed:fade-out-0" />
        <AlertDialog.Content
          onEscapeKeyDown={keepEscape}
          onCloseAutoFocus={(e) => {
            e.preventDefault()
            end.restoreFocus()
          }}
          className="fixed left-1/2 top-1/2 z-[60] w-[calc(100vw-2rem)] max-w-[25rem] -translate-x-1/2 -translate-y-1/2 overflow-hidden rounded-[1.5rem] bg-popover p-6 text-popover-foreground shadow-[0_32px_64px_-24px_rgb(0_0_0/0.45),0_12px_24px_-12px_rgb(0_0_0/0.18)] ring-1 ring-foreground/10 duration-200 data-open:animate-in data-open:fade-in-0 data-open:zoom-in-95 data-open:slide-in-from-bottom-2 data-closed:animate-out data-closed:fade-out-0 data-closed:zoom-out-95 dark:shadow-[0_32px_64px_-24px_rgb(0_0_0/0.8)]"
        >
          <span
            aria-hidden="true"
            className="mb-5 grid size-12 place-items-center rounded-2xl bg-danger/[0.08] text-danger-ink ring-1 ring-danger/20"
          >
            <HugeiconsIcon icon={UserRemove01Icon} className="size-[1.375rem]" strokeWidth={1.9} />
          </span>
          <AlertDialog.Title className="text-[1.125rem] font-semibold tracking-[-0.015em]">
            {t("selfService.delegations.end.title")}
          </AlertDialog.Title>
          {item && (
            <div className="mt-4 flex items-center gap-3 rounded-tile bg-foreground/[0.04] px-3 py-2.5">
              <span
                aria-hidden="true"
                className="grid size-9 shrink-0 place-items-center rounded-full bg-background text-[0.8125rem] font-semibold text-foreground ring-1 ring-foreground/10"
              >
                {initials(name)}
              </span>
              <span className="min-w-0">
                <span className="block truncate text-[0.875rem] font-semibold" data-private="">
                  {name}
                </span>
                <span className="num block truncate text-[0.75rem] text-[color-mix(in_oklab,var(--muted-foreground)_76%,var(--foreground))]">
                  {range(item.start, item.end, locale)}
                </span>
              </span>
            </div>
          )}
          <AlertDialog.Description className="mt-3 text-[0.875rem] leading-relaxed text-muted-foreground">
            {t("selfService.delegations.end.body", { name })}
          </AlertDialog.Description>
          {end.error && (
            <div
              role="alert"
              className="mt-4 rounded-2xl border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-[0.8125rem] text-amber-800 dark:text-amber-300"
            >
              {t(
                end.unsure
                  ? "selfService.delegations.end.unsure"
                  : "selfService.delegations.end.failed",
              )}
              <StateDetail detail={end.error} tone="warn" />
            </div>
          )}
          <div className="mt-6 flex flex-col-reverse gap-2.5 min-[400px]:flex-row">
            <AlertDialog.Cancel
              disabled={end.busy}
              className={cn(
                BUTTON,
                "bg-foreground/[0.06] text-foreground hover:bg-foreground/[0.1]",
              )}
            >
              {t("selfService.delegations.end.keep")}
            </AlertDialog.Cancel>
            <button
              type="button"
              onClick={end.confirm}
              disabled={end.busy}
              aria-busy={end.busy || undefined}
              className={cn(
                BUTTON,
                "bg-[color-mix(in_oklab,var(--danger)_78%,black)] text-white shadow-sm hover:bg-[color-mix(in_oklab,var(--danger)_70%,black)]",
              )}
            >
              {end.busy && (
                <span
                  aria-hidden="true"
                  className="size-4 animate-spin rounded-full border-2 border-white/40 border-t-white"
                />
              )}
              {t(end.busy ? "selfService.delegations.end.busy" : "selfService.delegations.end.do")}
            </button>
          </div>
        </AlertDialog.Content>
      </AlertDialog.Portal>
    </AlertDialog.Root>
  )
}
