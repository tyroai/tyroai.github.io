import { useState } from "react"
import { Link } from "react-router-dom"
import { HugeiconsIcon } from "@hugeicons/react"
import ArrowRight01Icon from "@hugeicons/core-free-icons/ArrowRight01Icon"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from "@/components/ui/sheet"
import { useIsMobile } from "@/hooks/use-mobile"
import { useBackToClose } from "@/hooks/useBackToClose"
import { useSheetDrag } from "@/hooks/useSheetDrag"
import { useHoverPopover } from "@/hooks/useHoverPopover"
import { useLocale } from "@/hooks/useLocale"
import { alignFor } from "@/lib/placement"
import { cn } from "@/lib/utils"
import "./insightTip.css"

const TIP_SIZE = { width: 288, height: 300 }
const LIST_SIZE = { width: 352, height: 440 }
const OPPOSITE = { top: "bottom", bottom: "top", left: "right", right: "left" }

const ACTION_CLASS =
  "mt-3 inline-flex items-center gap-1 self-start rounded-full bg-white/10 px-3 py-1.5 text-[0.75rem] font-semibold text-white outline-none ring-1 ring-white/15 transition-colors hover:bg-white/15 focus-visible:ring-2 focus-visible:ring-white/60 [@media(pointer:coarse)]:min-h-10"

function TipAction({ action, onDone }) {
  const body = (
    <>
      {action.label}
      <HugeiconsIcon
        icon={ArrowRight01Icon}
        className="size-3.5 rtl:rotate-180"
        strokeWidth={2}
        aria-hidden="true"
      />
    </>
  )
  if (action.to) {
    return (
      <Link to={action.to} className={ACTION_CLASS}>
        {body}
      </Link>
    )
  }
  return (
    <button
      type="button"
      onClick={() => {
        onDone()
        requestAnimationFrame(() => action.onClick())
      }}
      className={ACTION_CLASS}
    >
      {body}
    </button>
  )
}

function TipRows({ rows, limit, valueLang }) {
  const { t } = useLocale()
  const [all, setAll] = useState(false)
  const hidden = limit ? rows.length - limit : 0
  const shown = hidden > 0 && !all ? rows.slice(0, limit) : rows
  return (
    <>
      <dl
        className={cn(
          "mt-3 grid grid-cols-[auto_minmax(0,1fr)] items-baseline gap-x-3 gap-y-2 text-[0.8125rem] leading-snug",
          all && "max-h-[min(50vh,18rem)] overflow-y-auto pr-1 [scrollbar-width:thin]",
        )}
      >
        {shown.map((r, i) => (
          <div key={i} className="contents">
            <dt className="max-w-[8rem] tabular-nums text-white/55 [overflow-wrap:anywhere]">
              {r.label}
            </dt>
            <dd
              lang={valueLang ?? undefined}
              className="min-w-0 font-medium [overflow-wrap:anywhere]"
            >
              {r.to ? (
                <Link
                  to={r.to}
                  className="rounded-sm underline decoration-white/25 underline-offset-[0.2em] outline-none transition-colors hover:decoration-white/70 focus-visible:ring-2 focus-visible:ring-white/50"
                >
                  {r.value}
                </Link>
              ) : (
                r.value
              )}
            </dd>
          </div>
        ))}
      </dl>
      {hidden > 0 && !all && (
        <button
          type="button"
          onClick={() => setAll(true)}
          className="mt-1.5 self-start rounded-sm text-[0.75rem] font-medium text-white/70 underline decoration-white/25 underline-offset-[0.2em] outline-none transition-colors hover:text-white focus-visible:ring-2 focus-visible:ring-white/50 [@media(pointer:coarse)]:min-h-10"
        >
          {t("myspace.tip.more", { n: hidden })}
        </button>
      )}
    </>
  )
}

function TipBody({
  title,
  kicker,
  rows,
  limit,
  list,
  more,
  note,
  action,
  valueLang,
  glass,
  close,
}) {
  const { locale } = useLocale()
  return (
    <>
      {
}
      <p className="text-[0.9375rem] font-semibold leading-snug [overflow-wrap:anywhere] [&::first-letter]:uppercase">
        {title}
      </p>
      {kicker && (
        <p
          lang={locale}
          className={cn(
            "mt-0.5 text-[0.6875rem] font-semibold uppercase tracking-[0.1em]",
            glass ? "text-brand" : "text-[color-mix(in_oklch,var(--brand-to)_62%,white)]",
          )}
        >
          {kicker}
        </p>
      )}
      {
}
      {rows?.length > 0 && <TipRows rows={rows} limit={limit} valueLang={valueLang} />}
      {
}
      {typeof list === "function" ? list(close) : list}
      { }
      {more && !limit && <p className="mt-1.5 text-[0.75rem] text-white/55">{more}</p>}
      {note && <p className="mt-3 text-[0.75rem] leading-snug text-white/65">{note}</p>}
      {action && <TipAction action={action} onDone={close} />}
    </>
  )
}

export function InsightTip({
  title,
  kicker,
  rows,
  limit,
  list,
  more,
  note,
  action,
  side = "top",
  align = "center",
  valueLang = "tr",
  look = "dark",
  children,
}) {
  const tip = useHoverPopover({
    side,
    prefer: [side, OPPOSITE[side]],
    size: list ? LIST_SIZE : TIP_SIZE,
  })
  const isMobile = useIsMobile()
  const [sheetOpen, setSheetOpen] = useState(false)
  const { contentRef, overlayRef, grip } = useSheetDrag(() => setSheetOpen(false))
  useBackToClose(sheetOpen && isMobile, () => setSheetOpen(false))
  const glass = look === "glass"
  const bodyProps = { title, kicker, rows, limit, list, more, note, action, valueLang, glass }

  if (isMobile && list) {
    return (
      <Sheet open={sheetOpen} onOpenChange={setSheetOpen}>
        <SheetTrigger asChild>{children}</SheetTrigger>
        <SheetContent
          ref={contentRef}
          overlayRef={overlayRef}
          side="bottom"
          showCloseButton={false}
          aria-describedby={undefined}
          className={cn(
            "max-h-[85dvh] gap-0 overflow-y-auto overscroll-contain rounded-t-3xl [scrollbar-gutter:auto]! border-0 px-4 pb-[max(env(safe-area-inset-bottom),1.25rem)] pt-2.5",
            glass ? "insight-glass" : "bg-neutral-900 text-white dark:bg-neutral-800",
          )}
        >
          <div {...grip} className="-mx-4 -mt-2.5 shrink-0 px-4 pb-3 pt-2.5">
            <span
              aria-hidden="true"
              className={cn(
                "mx-auto block h-1 w-10 rounded-full",
                glass ? "bg-foreground/20" : "bg-white/25",
              )}
            />
          </div>
          <SheetTitle className="sr-only">{title}</SheetTitle>
          <TipBody {...bodyProps} close={() => setSheetOpen(false)} />
        </SheetContent>
      </Sheet>
    )
  }

  return (
    <Popover open={tip.open} onOpenChange={tip.onOpenChange}>
      <PopoverTrigger asChild {...tip.triggerProps}>
        {children}
      </PopoverTrigger>
      <PopoverContent
        side={tip.side}
        align={alignFor(tip.side, align)}
        sideOffset={8}
        collisionPadding={12}
        {...tip.contentProps}
        aria-label={title}
        className={cn(
          "max-h-[var(--radix-popover-content-available-height)] max-w-[calc(100vw-1.5rem)] gap-0 overflow-y-auto overscroll-contain [scrollbar-gutter:auto]! p-4",
          glass
            ? "insight-glass rounded-[1.25rem] border-0"
            : "bg-neutral-900 text-white shadow-2xl ring-1 ring-white/10 dark:bg-neutral-800",
          list ? "w-[22rem]" : "w-72",
        )}
      >
        <TipBody {...bodyProps} close={tip.close} />
      </PopoverContent>
    </Popover>
  )
}
