import { HugeiconsIcon } from "@hugeicons/react"
import Cancel01Icon from "@hugeicons/core-free-icons/Cancel01Icon"
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetDescription,
  SheetTitle,
} from "@/components/ui/sheet"
import { useBackToClose } from "@/hooks/useBackToClose"
import { useLocale } from "@/hooks/useLocale"
import { useReturnFocus } from "@/hooks/useReturnFocus"
import { useSheetDrag } from "@/hooks/useSheetDrag"
import { cn } from "@/lib/utils"

/**
 * Telefonun alttan açılan çekmecesi: yana açılan liste dar ekrandan taşan seçimler (Tema, Dil)
 * burada açılır. Tutamak + başlık + kapat; içerik kendi içinde kayar, alt kenar güvenli alana
 * kadar dolgulu. Ekranı aşmaz (en çok %88). Kapanınca odak açan öğeye döner (`useReturnFocus`).
 * Tutamak ve başlıktan aşağı sürüklenince çekmece parmağı 1:1 izler; bırakınca hız + mesafe karar
 * verir, yay bulunduğu yerden sürer (`hooks/useSheetDrag`). `footer`: kaymayan alt şerit.
 * `closeOnBack`: Geri tuşu çekmeceyi kapatır (`true`) ya da bu işlevi çağırır (`false` dönerse
 * açık kalır).
 *
 * Ekran klavyesi için yukarı kalkma (tyroAI'daki `sheetLift`) yok: burada yazı kutusu barındıran
 * çekmece yok. Biri eklenirse o parça ve `useKeepFieldVisible` birlikte getirilmeli.
 */
export function BottomSheet({
  open,
  onOpenChange,
  title,
  description,
  className,
  onOpenAutoFocus,
  onCloseAutoFocus,
  onEscapeKeyDown,
  onPointerDownOutside,
  returnFocus,
  closeOnBack,
  footer,
  children,
}) {
  const { t } = useLocale()
  const back = useReturnFocus(returnFocus)
  useBackToClose(open && Boolean(closeOnBack), () =>
    typeof closeOnBack === "function" ? closeOnBack() : onOpenChange(false),
  )
  const { contentRef, overlayRef, grip } = useSheetDrag(() => onOpenChange(false))
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        ref={contentRef}
        overlayRef={overlayRef}
        side="bottom"
        showCloseButton={false}
        onOpenAutoFocus={(e) => {
          back.onOpenAutoFocus()
          onOpenAutoFocus?.(e)
        }}
        onCloseAutoFocus={(e) => {
          onCloseAutoFocus?.(e)
          back.onCloseAutoFocus(e)
        }}
        onEscapeKeyDown={onEscapeKeyDown}
        onPointerDownOutside={onPointerDownOutside}
        // Açıklama yoksa Radix'in "Description eksik" uyarısı susturulur (bağlantı da kurulmaz).
        {...(description ? {} : { "aria-describedby": undefined })}
        className={cn(
          "max-h-[88dvh] rounded-t-[1.75rem] border-x-0 bg-background pb-[max(1rem,env(safe-area-inset-bottom))] text-sm",
          className,
        )}
      >
        <div {...grip} className="shrink-0">
          <span
            aria-hidden="true"
            className="mx-auto mt-2.5 block h-1.5 w-10 rounded-full bg-foreground/15 [@media(max-height:500px)]:hidden"
          />
          <div className="flex items-center justify-between gap-3 px-5 pb-2 pt-2 [@media(max-height:500px)]:pt-1.5">
            <SheetTitle className="text-[1rem] font-semibold tracking-[-0.01em]">
              {title}
            </SheetTitle>
            <SheetClose
              aria-label={t("sheet.close")}
              className="-me-2 grid size-9 shrink-0 place-items-center rounded-full text-muted-foreground transition hover:bg-foreground/[0.05] hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40 pointer-coarse:size-11"
            >
              <HugeiconsIcon icon={Cancel01Icon} className="size-4" strokeWidth={2} />
            </SheetClose>
          </div>
        </div>
        {description && <SheetDescription className="sr-only">{description}</SheetDescription>}
        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 pb-2 focus-visible:outline-none">
          {children}
        </div>
        {footer && <div className="shrink-0 border-t border-border/60 px-5 pt-3">{footer}</div>}
      </SheetContent>
    </Sheet>
  )
}
