import { useState } from "react"
import { HugeiconsIcon } from "@hugeicons/react"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { BrandOrb } from "@/components/brand/BrandOrb"
import { BottomSheet } from "@/components/common/BottomSheet"
import { useIsMobile } from "@/hooks/use-mobile"
import { useBackToClose } from "@/hooks/useBackToClose"
import { useLocale } from "@/hooks/useLocale"
import { cn } from "@/lib/utils"


export function BrandDialog({
  open,
  onOpenChange,
  title,
  description,
  busy,
  children,
  footer,
  className,
  plain = false,
}) {
  const { locale } = useLocale()
  const phone = useIsMobile()
  useBackToClose(open && !phone, () => onOpenChange(false))
  if (phone) {
    return (
      <BottomSheet
        open={open}
        onOpenChange={onOpenChange}
        title={title}
        description={description}
        closeOnBack
        footer={
          <div className="flex gap-2 pb-[max(env(safe-area-inset-bottom),0.75rem)] [&>button]:h-11 [&>button]:flex-1 [&>button]:rounded-full [&>button:first-child]:border-0 [&>button:first-child]:bg-muted">
            {footer}
          </div>
        }
      >
        <div lang={locale} className="flex flex-col gap-3.5 pb-4 pt-1">
          {children}
        </div>
      </BottomSheet>
    )
  }
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        onEscapeKeyDown={(e) => {
          if (document.activeElement?.getAttribute("aria-expanded") === "true") e.preventDefault()
        }}
        className={cn("flex flex-col overflow-hidden p-0 sm:max-w-lg sm:pb-0", className)}
      >
        <div className="flex min-h-0 flex-1 flex-col items-stretch sm:flex-row">
          {
}
          {!plain && (
            <div className="relative flex shrink-0 items-center justify-center overflow-hidden bg-gradient-to-br from-brand-soft/70 via-brand-soft/25 to-transparent py-4 sm:w-[10rem] sm:py-0 [@media(max-height:34rem)]:hidden">
              <BrandOrb
                surface="dashboard"
                state={busy ? "thinking" : "idle"}
                expressive
                size={104}
              />
            </div>
          )}

          <div className="flex min-h-0 min-w-0 flex-1 flex-col">
            <div
              className={cn(
                "min-h-0 flex-1 overflow-y-auto overscroll-contain p-5 pb-4",
                plain && "sm:p-7 sm:pb-5",
              )}
            >
              <DialogHeader className="space-y-1.5 pe-6 text-left">
                <DialogTitle
                  lang={locale}
                  className="text-[1.0625rem] leading-tight tracking-[-0.01em]"
                >
                  {title}
                </DialogTitle>
                {description ? (
                  <DialogDescription className="text-[0.8125rem] leading-snug">
                    {description}
                  </DialogDescription>
                ) : null}
              </DialogHeader>

              <div className="mt-4 flex flex-col gap-3.5">{children}</div>
            </div>

            <DialogFooter className="shrink-0 gap-2 border-t border-border/60 px-5 pt-3 pb-[max(env(safe-area-inset-bottom),0.75rem)] sm:gap-2">
              {footer}
            </DialogFooter>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}

export function DestructiveDialog({
  open,
  onOpenChange,
  icon,
  title,
  description,
  consequences,
  confirmLabel,
  cancelLabel,
  onConfirm,
  busy,
  subject,
}) {
  const { locale } = useLocale()
  useBackToClose(open, () => onOpenChange(false))
  const [opener, setOpener] = useState(null)
  const [wasOpen, setWasOpen] = useState(open)
  if (open !== wasOpen) {
    setWasOpen(open)
    if (open) setOpener(document.activeElement)
  }
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        className="sm:max-w-md"
        onCloseAutoFocus={(event) => {
          if (!opener?.isConnected || opener === document.body) return
          event.preventDefault()
          opener.focus()
        }}
      >
        <DialogHeader className="text-left">
          <span
            aria-hidden="true"
            className="mb-1 grid size-10 place-items-center rounded-xl bg-destructive/10 text-destructive ring-1 ring-destructive/20"
          >
            <HugeiconsIcon icon={icon} className="size-5" strokeWidth={1.9} />
          </span>
          <DialogTitle lang={locale} className="text-[1.0625rem] leading-tight tracking-[-0.01em]">
            {title}
          </DialogTitle>
          <DialogDescription className="text-[0.8125rem] leading-snug">
            {description}
          </DialogDescription>
        </DialogHeader>

        {
}
        {subject ? (
          <div className="rounded-lg border border-border bg-muted/40 px-3 py-2 text-[0.8125rem] tracking-[0.015em] [font-variant-ligatures:none] text-foreground">
            {subject}
          </div>
        ) : null}

        {consequences?.length ? (
          <ul className="space-y-1">
            {consequences.map((c) => (
              <li
                key={c.text}
                className="flex items-start gap-2 text-[0.75rem] leading-snug text-muted-foreground"
              >
                <span
                  aria-hidden="true"
                  className={cn(
                    "mt-[0.3125rem] size-1 shrink-0 rounded-full",
                    c.kind === "keep" ? "bg-success" : "bg-destructive",
                  )}
                />
                {c.text}
              </li>
            ))}
          </ul>
        ) : null}

        <DialogFooter className="gap-2 sm:gap-2">
          { }
          <button
            type="button"
            autoFocus
            onClick={() => onOpenChange(false)}
            className="inline-flex h-9 items-center justify-center rounded-lg border border-border bg-background px-3.5 text-[0.8125rem] font-medium transition-colors hover:bg-foreground/[0.04] [@media(pointer:coarse)]:min-h-11"
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={busy}
            className="inline-flex h-9 items-center justify-center gap-1.5 rounded-lg bg-destructive px-3.5 dark:bg-destructive/60 text-[0.8125rem] font-medium text-white transition hover:brightness-110 disabled:opacity-60 [@media(pointer:coarse)]:min-h-11"
          >
            <HugeiconsIcon icon={icon} className="size-3.5" strokeWidth={2} />
            {confirmLabel}
          </button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
