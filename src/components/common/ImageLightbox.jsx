import { useEffect, useRef, useState } from "react"
import { Dialog as DialogPrimitive } from "radix-ui"
import { HugeiconsIcon } from "@hugeicons/react"
import ArrowLeft01Icon from "@hugeicons/core-free-icons/ArrowLeft01Icon"
import ArrowRight01Icon from "@hugeicons/core-free-icons/ArrowRight01Icon"
import Cancel01Icon from "@hugeicons/core-free-icons/Cancel01Icon"
import { useLocale } from "@/hooks/useLocale"
import { cn } from "@/lib/utils"
import { LightboxCaption } from "./LightboxCaption"
import { LightboxFigure } from "./LightboxFigure"

export function ImageLightbox({
  items = [],
  activeId,
  onActiveIdChange,
  onClose,
  onRotate,
  zoomable = false,
}) {
  const { t } = useLocale()
  const contentRef = useRef(null)
  const tools = Boolean(onRotate || zoomable)
  const index = items.findIndex((it) => it.id === activeId)
  const item = index >= 0 ? items[index] : null
  const open = Boolean(item)

  const [held, setHeld] = useState(null)
  if (item && (held?.item !== item || held.index !== index || held.total !== items.length)) {
    setHeld({ item, index, total: items.length })
  } else if (held && activeId && index === -1) {
    setHeld(null)
  }
  const view = item ? { item, index, total: items.length } : held

  useEffect(() => {
    if (activeId && index === -1) onClose?.()
  }, [activeId, index, onClose])

  const step = (delta) => {
    if (!view || view.total < 2) return
    const next = (view.index + delta + items.length) % items.length
    if (items[next]) onActiveIdChange?.(items[next].id)
  }

  const many = (view?.total ?? 0) > 1

  return (
    <DialogPrimitive.Root open={open} onOpenChange={(next) => !next && onClose?.()}>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay
          className={cn(
            "fixed inset-0 z-50 bg-black/80 supports-backdrop-filter:backdrop-blur-xs",
            "data-[state=open]:animate-in data-[state=open]:fade-in-0",
            "data-[state=closed]:animate-out data-[state=closed]:fade-out-0",
          )}
        />
        <DialogPrimitive.Content
          ref={contentRef}
          onEscapeKeyDown={(e) => e.stopPropagation()}
          onOpenAutoFocus={(e) => {
            if (!tools) return
            e.preventDefault()
            contentRef.current?.focus({ preventScroll: true })
          }}
          onKeyDown={(e) => {
            if (e.isDefaultPrevented()) return
            if (e.key === "ArrowRight") {
              e.preventDefault()
              step(1)
            } else if (e.key === "ArrowLeft") {
              e.preventDefault()
              step(-1)
            }
          }}
          aria-describedby={undefined}
          className={cn(
            "fixed inset-0 z-50 flex items-center justify-center p-4 outline-none",
            tools && "pt-16 pb-[max(1rem,env(safe-area-inset-bottom))] sm:px-16 shortest:pt-4",
            "data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=open]:zoom-in-95",
            "data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=closed]:zoom-out-95",
          )}
        >
          <DialogPrimitive.Title className="sr-only">
            {view?.item?.name || t("chat.attach.preview")}
          </DialogPrimitive.Title>

          {
}
          <div className="absolute inset-0" onClick={() => onClose?.()} aria-hidden />

          {view && tools && (
            <LightboxFigure
              view={view}
              many={many}
              onRotate={onRotate}
              zoomable={zoomable}
              onStep={step}
            />
          )}
          {view && !tools && (
            <figure className="relative z-10 flex max-h-full flex-col items-center gap-3">
              <img
                key={view.item.id}
                src={view.item.url}
                alt={view.item.name || ""}
                className="max-h-[calc(100dvh-9rem)] max-w-full rounded-xl bg-black/20 object-contain shadow-2xl ring-1 ring-white/15"
              />
              <LightboxCaption view={view} many={many} />
            </figure>
          )}

          {many && (
            <>
              <ViewerButton
                label={t("chat.attach.prev")}
                icon={ArrowLeft01Icon}
                onClick={() => step(-1)}
                className={cn("left-3 top-1/2 -translate-y-1/2", tools && OVER_IMAGE)}
              />
              <ViewerButton
                label={t("chat.attach.next")}
                icon={ArrowRight01Icon}
                onClick={() => step(1)}
                className={cn("right-3 top-1/2 -translate-y-1/2", tools && OVER_IMAGE)}
              />
            </>
          )}

          <ViewerButton
            label={t("chat.attach.closePreview")}
            icon={Cancel01Icon}
            onClick={() => onClose?.()}
            className={cn("right-3 top-3", tools && OVER_IMAGE)}
          />
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  )
}

const OVER_IMAGE = "bg-black/45 hover:bg-black/65"

function ViewerButton({ label, icon, onClick, className }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      title={label}
      className={cn(
        "absolute z-20 grid size-9 place-items-center rounded-full bg-white/10 text-white/90 ring-1 ring-white/20 backdrop-blur-sm pointer-coarse:size-11",
        "transition hover:bg-white/20 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white/70",
        className,
      )}
    >
      <HugeiconsIcon icon={icon} className="size-4" strokeWidth={2} />
    </button>
  )
}
