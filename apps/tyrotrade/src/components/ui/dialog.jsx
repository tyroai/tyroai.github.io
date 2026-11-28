"use client"

import * as React from "react"
import { Dialog as DialogPrimitive } from "radix-ui"

import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import { HugeiconsIcon } from "@hugeicons/react"
import Cancel01Icon from "@hugeicons/core-free-icons/Cancel01Icon"
import { LocaleContext } from "@/providers/LocaleProvider"
import { PHONE_CLOSE } from "@/components/ui/closeButton"
import { withTouchOpenFocus } from "@/components/ui/openFocus"

function Dialog({
  ...props
}) {
  return <DialogPrimitive.Root data-slot="dialog" {...props} />;
}

function DialogTrigger({
  ...props
}) {
  return <DialogPrimitive.Trigger data-slot="dialog-trigger" {...props} />;
}

function DialogPortal({
  ...props
}) {
  return <DialogPrimitive.Portal data-slot="dialog-portal" {...props} />;
}

function DialogClose({
  ...props
}) {
  return <DialogPrimitive.Close data-slot="dialog-close" {...props} />;
}

function DialogOverlay({
  className,
  ...props
}) {
  return (
    <DialogPrimitive.Overlay
      data-slot="dialog-overlay"
      className={cn(
        "fixed inset-0 isolate z-50 supports-backdrop-filter:backdrop-blur-xs",
        className
      )}
      {...props} />
  );
}

// Genişlik ailesi (docs/design-system.md → Katmanlar); elle max-w yazılmaz.
const DIALOG_SIZES = {
  sm: "sm:max-w-sm",
  md: "sm:max-w-lg",
  lg: "sm:max-w-xl",
  xl: "sm:max-w-4xl",
  full: "h-[min(92dvh,56rem)] w-[min(78rem,calc(100vw-2rem))] max-w-none sm:max-w-none",
};

// Telefonda büyük pencere tam ekran açılır (yerel uygulama gibi): kenar boşluğu ve köşe yok,
// gövde kendi içinde kayar. Köşe ve giriş hareketi surfaces.css'te `data-size`a bağlı.
const PHONE_FULL =
  "max-sm:inset-0 max-sm:h-dvh max-sm:max-h-dvh max-sm:w-full max-sm:max-w-none max-sm:translate-x-0 max-sm:translate-y-0 max-sm:pt-[max(env(safe-area-inset-top),1.25rem)]"
const FULL_ON_PHONE = new Set(["lg", "xl", "full"])

function DialogContent({
  className = "",
  children,
  size = "sm",
  showCloseButton = true,
  overlayClassName = "",
  ...props
}) {
  // Sağlayıcı dışında da çizilebilir (açılış ekranı); o zaman İngilizce kalır.
  const t = React.useContext(LocaleContext)?.t ?? (() => "Close")
  return (
    <DialogPortal>
      <DialogOverlay className={overlayClassName} />
      <DialogPrimitive.Content
        data-slot="dialog-content"
        data-size={size}
        className={cn(
          "fixed top-1/2 left-1/2 z-50 grid w-full max-w-[calc(100%-1.5rem)] -translate-x-1/2 -translate-y-1/2 gap-4 bg-popover p-5 text-xs/relaxed text-popover-foreground outline-none",
          // Keep the dialog within the viewport on mobile and let its body
          // scroll when the keyboard opens, so the footer (Save / Cancel)
          // stays reachable. pb-safe pushes the bottom padding past the
          // home indicator.
          "max-h-[calc(100dvh-1rem)] overflow-y-auto overscroll-contain pb-[max(env(safe-area-inset-bottom),1.25rem)] sm:max-h-[85vh] sm:pb-5",
          DIALOG_SIZES[size] ?? DIALOG_SIZES.sm,
          FULL_ON_PHONE.has(size) && PHONE_FULL,
          // Başlık kapatma çarpısının altına girmez (alt satır çarpıyla çakışıyordu).
          showCloseButton && "[&>[data-slot=dialog-header]]:pe-10 max-sm:[&>[data-slot=dialog-header]]:pe-12",
          // `[&>*]:min-w-0`: bu kutu bir GRID ve grid öğeleri `min-width: auto`
          // taşır — yani bir çocuk, içeriğinin min-content genişliğinin altına
          // İNEMEZ. `truncate` (nowrap) taşıyan bir metin min-content'i tüm
          // metnin genişliği yapıyor ve kolon kutuyu içeriden şişiriyor:
          // ölçüldü (2026-08-19), 525px'lik bir diyalogda içerik 670px'e
          // çıkıyor, sağdaki düğmeler 101px dışarıda kalıyor ve kapatma çarpısı
          // erişilemez oluyordu. `min-width: 0` çocukların küçülmesine izin
          // verir; kırpma yeniden çalışır. Tek diyalogda değil burada
          // düzeltiliyor, çünkü tuzak `grid`in kendisinde.
          "[&>*]:min-w-0",
          className
        )}
        {...props}
        onOpenAutoFocus={withTouchOpenFocus(props.onOpenAutoFocus)}>
        {children}
        {showCloseButton && (
          <DialogPrimitive.Close data-slot="dialog-close" asChild>
            <Button variant="ghost" className={cn("absolute top-4 right-4", PHONE_CLOSE)} size="icon-sm">
              <HugeiconsIcon icon={Cancel01Icon} strokeWidth={2} />
              <span className="sr-only">{t("sheet.close")}</span>
            </Button>
          </DialogPrimitive.Close>
        )}
      </DialogPrimitive.Content>
    </DialogPortal>
  );
}

function DialogHeader({
  className,
  ...props
}) {
  return (
    <div
      data-slot="dialog-header"
      className={cn("flex flex-col gap-1", className)}
      {...props} />
  );
}

function DialogFooter({
  className,
  showCloseButton = false,
  children,
  ...props
}) {
  return (
    <div
      data-slot="dialog-footer"
      className={cn("flex flex-col-reverse gap-2 sm:flex-row sm:justify-end", className)}
      {...props}>
      {children}
      {showCloseButton && (
        <DialogPrimitive.Close asChild>
          <Button variant="outline">Close</Button>
        </DialogPrimitive.Close>
      )}
    </div>
  );
}

function DialogTitle({
  className,
  ...props
}) {
  return (
    <DialogPrimitive.Title
      data-slot="dialog-title"
      className={cn("font-heading text-sm font-semibold", className)}
      {...props} />
  );
}

function DialogDescription({
  className,
  ...props
}) {
  return (
    <DialogPrimitive.Description
      data-slot="dialog-description"
      className={cn(
        "text-xs/relaxed text-muted-foreground *:[a]:underline *:[a]:underline-offset-3 *:[a]:hover:text-foreground",
        className
      )}
      {...props} />
  );
}

export {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogOverlay,
  DialogPortal,
  DialogTitle,
  DialogTrigger,
}
