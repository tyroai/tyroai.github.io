import { Suspense, lazy, useRef, useState } from "react"
import { HugeiconsIcon } from "@hugeicons/react"
import Attachment01Icon from "@hugeicons/core-free-icons/Attachment01Icon"
import { HoverCard, HoverCardContent, HoverCardTrigger } from "@/components/ui/hover-card"
import { PersonAvatar } from "@/components/common/PersonAvatar"
import { useLocale } from "@/hooks/useLocale"
import { cn } from "@/lib/utils"

const MailDetailCard = lazy(() =>
  import("./MailDetailCard").then((m) => ({ default: m.MailDetailCard })),
)
import { stamp } from "./mailFormat"

export function MailRow({ m, photo, panelRef, onExpand }) {
  const { t, locale } = useLocale()
  const rowRef = useRef(null)
  const [offset, setOffset] = useState(0)
  return (
    <li>
      <HoverCard
        openDelay={250}
        closeDelay={150}
        onOpenChange={(next) => {
          if (next && rowRef.current && panelRef?.current) {
            setOffset(
              Math.round(
                panelRef.current.getBoundingClientRect().top -
                  rowRef.current.getBoundingClientRect().top,
              ),
            )
          }
        }}
      >
        <HoverCardTrigger asChild>
          {
}
          <button
            type="button"
            ref={rowRef}
            onClick={() => onExpand?.(m)}
            className={cn(
              "flex w-full items-start gap-2.5 px-3 py-2.5 text-left transition hover:bg-accent/40",
              "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-brand/40",
              !m.isRead && "bg-accent/20",
            )}
          >
            {
}
            <span
              aria-hidden="true"
              className={cn(
                "mt-3 size-1.5 shrink-0 rounded-full",
                m.isRead ? "bg-transparent" : "bg-brand",
              )}
            />
            <PersonAvatar name={m.from || "?"} photo={photo} className="mt-0.5 size-8" />
            <div className="min-w-0 flex-1">
              <div className="flex items-baseline justify-between gap-2">
                <span
                  className={cn(
                    "truncate text-[0.75rem]",
                    m.isRead ? "text-muted-foreground" : "font-semibold text-foreground",
                  )}
                >
                  {m.from || t("mail.unknownSender")}
                </span>
                <span className="flex shrink-0 items-center gap-1 text-[0.625rem] tabular-nums text-muted-foreground">
                  {m.importance === "high" && <span className="font-bold text-destructive">!</span>}
                  {m.hasAttachments && (
                    <HugeiconsIcon
                      icon={Attachment01Icon}
                      className="size-3 text-muted-foreground/60"
                      strokeWidth={1.8}
                    />
                  )}
                  {stamp(m.received, locale)}
                </span>
              </div>
              <p
                className={cn(
                  "truncate text-[0.75rem] leading-snug",
                  m.isRead ? "text-foreground/70" : "font-medium text-foreground",
                )}
              >
                {m.subject || t("mail.noSubject")}
              </p>
              {m.preview && (
                <p className="mt-0.5 line-clamp-1 text-[0.6875rem] text-muted-foreground">
                  {m.preview}
                </p>
              )}
            </div>
          </button>
        </HoverCardTrigger>
        <HoverCardContent
          side="left"
          align="start"
          alignOffset={offset}
          sideOffset={10}
          sticky="always"
          collisionPadding={12}
          updatePositionStrategy="always"
          className="flex max-h-[calc(100dvh-1.5rem)] w-[min(26rem,calc(100vw-3rem))] flex-col overflow-hidden p-0"
        >
          <Suspense fallback={<div className="h-40" aria-hidden="true" />}>
            <MailDetailCard m={m} photo={photo} onExpand={onExpand} />
          </Suspense>
        </HoverCardContent>
      </HoverCard>
    </li>
  )
}
