import * as React from "react"
import { Dialog as SheetPrimitive } from "radix-ui"

import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import { HugeiconsIcon } from "@hugeicons/react"
import Cancel01Icon from "@hugeicons/core-free-icons/Cancel01Icon"
import { LocaleContext } from "@/providers/LocaleProvider"
import { PHONE_CLOSE } from "@/components/ui/closeButton"
import { withTouchOpenFocus } from "@/components/ui/openFocus"

function Sheet({
  ...props
}) {
  return <SheetPrimitive.Root data-slot="sheet" {...props} />;
}

function SheetTrigger({
  ...props
}) {
  return <SheetPrimitive.Trigger data-slot="sheet-trigger" {...props} />;
}

function SheetClose({
  ...props
}) {
  return <SheetPrimitive.Close data-slot="sheet-close" {...props} />;
}

function SheetPortal({
  ...props
}) {
  return <SheetPrimitive.Portal data-slot="sheet-portal" {...props} />;
}

function SheetOverlay({
  className,
  ...props
}) {
  return (
    <SheetPrimitive.Overlay
      data-slot="sheet-overlay"
      className={cn(
        "fixed inset-0 z-50 supports-backdrop-filter:backdrop-blur-xs",
        className
      )}
      {...props} />
  );
}

/**
 * Kenara göre yerleşim ve VARSAYILAN genişlik.
 *
 * Bunlar bilinçli olarak DÜZ sınıf — `data-[side=right]:` önekiyle değil.
 * Önekli hâlleri derlenen kurala fazladan bir `[data-side=right]` öznitelik
 * seçicisi ekliyor, yani özgüllük (0,2,0) oluyor ve çağıranın düz
 * `sm:max-w-[47.5rem]`'i (0,1,0) hiçbir zaman kazanamıyordu. Sonuç: sağdan
 * açılan HER panel — Aylık P&L detayı (760px), BI detayı (620px), Gider
 * Karşılaştırması (460px), KPI çekmecesi (480px) — bildirdiği genişlik ne
 * olursa olsun 24rem (384px) açılıyordu. Derlenmiş CSS'te ölçüldü
 * (2026-08-19): `.data-\[side=right\]:sm:max-w-sm[data-side=right]`
 * kazanıyor, `.sm:max-w-[47.5rem]` kaybediyor.
 *
 * Düz sınıflar aynı özgüllükte durduğu için `cn()` içindeki tailwind-merge
 * onları çağıranın verdiğiyle DEĞİŞTİREBİLİR — mekanizma yeniden çalışır
 * hâle gelir. Kayma animasyonları öneki korur: onları kimse ezmiyor.
 */
const SIDE_CLASSES = {
  top: "inset-x-0 top-0 h-auto border-b",
  bottom: "inset-x-0 bottom-0 h-auto border-t",
  left: "inset-y-0 left-0 h-full w-3/4 border-r sm:max-w-sm",
  // Telefonda üst kenar durum çubuğunun altında başlar (ana ekrana eklenmiş uygulamada).
  right: "inset-y-0 right-0 h-full w-3/4 border-l sm:max-w-sm max-sm:pt-[env(safe-area-inset-top)]",
}

function SheetContent({
  className,
  children,
  side = "right",
  showCloseButton = true,
  overlayRef,
  ...props
}) {
  // Sağlayıcı dışında da çizilebilir (açılış ekranı); o zaman İngilizce kalır.
  const t = React.useContext(LocaleContext)?.t ?? (() => "Close")
  return (
    <SheetPortal>
      <SheetOverlay ref={overlayRef} />
      <SheetPrimitive.Content
        data-slot="sheet-content"
        data-side={side}
        className={cn(
          "fixed z-50 flex flex-col bg-popover bg-clip-padding text-xs/relaxed text-popover-foreground",
          SIDE_CLASSES[side] ?? SIDE_CLASSES.right,
          className
        )}
        {...props}
        onOpenAutoFocus={withTouchOpenFocus(props.onOpenAutoFocus)}>
        {children}
        {showCloseButton && (
          <SheetPrimitive.Close data-slot="sheet-close" asChild>
            <Button
              variant="ghost"
              className={cn("absolute top-4 right-4", PHONE_CLOSE, "max-sm:top-[calc(env(safe-area-inset-top)+0.75rem)]")}
              size="icon-sm"
            >
              <HugeiconsIcon icon={Cancel01Icon} strokeWidth={2} />
              <span className="sr-only">{t("sheet.close")}</span>
            </Button>
          </SheetPrimitive.Close>
        )}
      </SheetPrimitive.Content>
    </SheetPortal>
  );
}

function SheetHeader({
  className,
  ...props
}) {
  return (
    <div
      data-slot="sheet-header"
      className={cn("flex flex-col gap-1.5 p-5", className)}
      {...props} />
  );
}

function SheetFooter({
  className,
  ...props
}) {
  return (
    <div
      data-slot="sheet-footer"
      className={cn("mt-auto flex flex-col gap-2 p-5", className)}
      {...props} />
  );
}

function SheetTitle({
  className,
  ...props
}) {
  return (
    <SheetPrimitive.Title
      data-slot="sheet-title"
      className={cn("font-heading text-sm font-semibold text-foreground", className)}
      {...props} />
  );
}

function SheetDescription({
  className,
  ...props
}) {
  return (
    <SheetPrimitive.Description
      data-slot="sheet-description"
      className={cn("text-xs/relaxed text-muted-foreground", className)}
      {...props} />
  );
}

export {
  Sheet,
  SheetTrigger,
  SheetClose,
  SheetContent,
  SheetHeader,
  SheetFooter,
  SheetTitle,
  SheetDescription,
}
