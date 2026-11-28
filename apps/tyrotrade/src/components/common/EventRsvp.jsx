import { useState } from "react"
import { HugeiconsIcon } from "@hugeicons/react"
import Cancel01Icon from "@hugeicons/core-free-icons/Cancel01Icon"
import HelpCircleIcon from "@hugeicons/core-free-icons/HelpCircleIcon"
import Loading03Icon from "@hugeicons/core-free-icons/Loading03Icon"
import Tick02Icon from "@hugeicons/core-free-icons/Tick02Icon"
import { useLocale } from "@/hooks/useLocale"
import { RSVP_ACTIONS } from "@/lib/calendarInvites"
import { cn } from "@/lib/utils"

const ICON = { accept: Tick02Icon, tentativelyAccept: HelpCircleIcon, decline: Cancel01Icon }
const LABEL = {
  accept: "myspace.invite.accept",
  tentativelyAccept: "myspace.invite.tentative",
  decline: "myspace.invite.decline",
}
// Simge durum renginde, yazı nötr: renk yalnız anlam taşıyan yerde.
const TONE = {
  accept: "text-emerald-600 dark:text-emerald-400",
  tentativelyAccept: "text-amber-600 dark:text-amber-400",
  decline: "text-red-600 dark:text-red-400",
}

/**
 * Yanıt bekleyen davetin düğmeleri — durum satırının altında tek sıra, eşit genişlikte: Kabul et ·
 * Belki · Reddet. `pending`: o an giden yanıt (dönen simge, hepsi kapalı); `onAnswer(action)`.
 */
export function EventRsvp({ pending, onAnswer }) {
  const { t } = useLocale()
  return (
    <div role="group" aria-label={t("calendar.rsvp")} className="mt-2 grid grid-cols-3 gap-1.5">
      {RSVP_ACTIONS.map((action) => (
        <button
          key={action}
          type="button"
          disabled={Boolean(pending)}
          onClick={(e) => {
            e.stopPropagation()
            onAnswer(action)
          }}
          className="flex h-8 items-center justify-center gap-1 rounded-lg border border-border bg-background text-[0.6875rem] font-semibold text-foreground/85 transition hover:bg-accent/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-60 pointer-coarse:h-11"
        >
          <HugeiconsIcon
            icon={pending === action ? Loading03Icon : ICON[action]}
            className={cn(
              "size-3.5",
              TONE[action],
              pending === action && "animate-spin motion-reduce:animate-none",
            )}
            strokeWidth={2.2}
            aria-hidden="true"
          />
          <span className="truncate">{t(LABEL[action])}</span>
        </button>
      ))}
    </div>
  )
}

/**
 * Kartın "Yanıtınız" satırı: durum yazısı, yanıtsız davette Outlook bağlantısı ve (kendi takvimimdeki,
 * bitmemiş davette) Kabul et · Belki · Reddet. Başkasının takvimindeki etkinlik buradan yanıtlanamaz.
 */
export function EventResponseRow({ event, needsAnswer, responseText, busy, onAnswer }) {
  const { t } = useLocale()
  const [now] = useState(() => Date.now())
  return (
    <div>
      <div className="flex items-center justify-between gap-2">
        <span className={cn(needsAnswer ? "text-foreground/85" : "text-muted-foreground")}>
          {responseText}
        </span>
        {event.webLink && needsAnswer && (
          <a
            href={event.webLink}
            target="_blank"
            rel="noopener noreferrer"
            className="shrink-0 rounded-md border border-border px-2.5 py-1 text-[0.6875rem] font-semibold text-foreground/85 transition hover:bg-accent/60"
          >
            {t("calendar.rsvp")}
          </a>
        )}
      </div>
      {needsAnswer && !event.owner && event.end.getTime() > now && (
        <EventRsvp pending={busy} onAnswer={onAnswer} />
      )}
    </div>
  )
}
