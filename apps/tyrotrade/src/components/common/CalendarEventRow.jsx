import { useState } from "react"
import { EventResponseRow } from "@/components/common/EventRsvp"
import { useRsvp } from "@/hooks/useRsvp"
import { RSVP_RESULT } from "@/lib/calendarInvites"
import { HugeiconsIcon } from "@hugeicons/react"
import AiChat02Icon from "@hugeicons/core-free-icons/AiChat02Icon"
import BubbleChatIcon from "@hugeicons/core-free-icons/BubbleChatIcon"
import Calendar03Icon from "@hugeicons/core-free-icons/Calendar03Icon"
import Clock01Icon from "@hugeicons/core-free-icons/Clock01Icon"
import Location01Icon from "@hugeicons/core-free-icons/Location01Icon"
import SquareArrowExpand01Icon from "@hugeicons/core-free-icons/SquareArrowExpand01Icon"
import UserGroupIcon from "@hugeicons/core-free-icons/UserGroupIcon"
import Video01Icon from "@hugeicons/core-free-icons/Video01Icon"
import { HoverCard, HoverCardContent, HoverCardTrigger } from "@/components/ui/hover-card"
import { Separator } from "@/components/ui/separator"
import { PersonAvatar } from "@/components/common/PersonAvatar"
import { useLocale } from "@/hooks/useLocale"
import { usePeoplePhotos } from "@/hooks/usePeoplePhotos"
import { usePresence } from "@/hooks/usePresence"
import { setPendingAsk, requestOpenChat } from "@/lib/chatBus"
import { getDateTimeFormat } from "@/lib/intl-cache"
import { cn } from "@/lib/utils"

// h23 is forced rather than left to the locale: en-US would render 02:00 PM,
// and an operations screen reads schedules in 24-hour time regardless of UI
// language. The date parts still follow the locale.
const OPTS_TIME = { hour: "2-digit", minute: "2-digit", hourCycle: "h23" }
const OPTS_DAY_FULL = { weekday: "long", day: "numeric", month: "long", year: "numeric" }

function duration(event, t) {
  if (event.isAllDay) return t("calendar.allDay")
  const minutes = Math.round((event.end - event.start) / 60000)
  if (minutes < 60) return t("calendar.durationMinutes").replace("{minutes}", String(minutes))
  const hours = Math.floor(minutes / 60)
  const rest = minutes % 60
  if (!rest) return t("calendar.durationHours").replace("{hours}", String(hours))
  return t("calendar.durationHoursMinutes")
    .replace("{hours}", String(hours))
    .replace("{minutes}", String(rest))
}

/** Live now, or starting within the next 15 minutes. */
function isImminent(event) {
  const now = Date.now()
  if (event.isAllDay) return false
  return now >= event.start.getTime() - 15 * 60000 && now < event.end.getTime()
}

/**
 * The rail is the RSVP, exactly as Outlook draws it: a solid bar means this
 * meeting is settled on my calendar (accepted, or mine), diagonal stripes mean
 * it is still waiting on me. The waiting colour is the app's one
 * palette-independent dark orange (--chart-4) so it reads as attention in
 * every palette without becoming an error red.
 */
const ATTENTION = "var(--chart-4)"

function railProps(event) {
  if (event.isCancelled || event.myResponse === "declined") {
    return { className: "bg-muted-foreground/30" }
  }
  if (event.myResponse === "organizer" || event.myResponse === "accepted") {
    return { className: "bg-brand" }
  }
  const color = event.myResponse === "tentativelyAccepted" ? "var(--brand-via)" : ATTENTION
  return {
    style: {
      backgroundColor: `color-mix(in oklab, ${color} 18%, transparent)`,
      backgroundImage: `repeating-linear-gradient(135deg, ${color} 0px, ${color} 2.5px, transparent 2.5px, transparent 5.5px)`,
    },
  }
}

/** Attendees with the organizer folded in and duplicates dropped — Graph
 *  repeats the organizer in the attendee list on some tenants. */
function uniqueAttendees(event) {
  const seen = new Set()
  const out = []
  for (const a of event.attendees) {
    const key = (a.address || a.name).toLowerCase()
    if (seen.has(key)) continue
    seen.add(key)
    out.push(a)
  }
  return out
}

export function CalendarEventRow({ event }) {
  const { locale, t } = useLocale()
  const timeFmt = getDateTimeFormat(locale, OPTS_TIME)
  const online = event.isOnlineMeeting
  const where = online ? t("calendar.teamsMeeting") : event.location || t("calendar.noLocation")
  const live = isImminent(event)
  const people = uniqueAttendees(event)

  // Photos for what the ROW shows; the detail card asks for its own longer
  // list when it opens. The module cache makes the overlap free.
  const photos = usePeoplePhotos([
    ...people.slice(0, 5).map((a) => a.address),
    event.organizerAddress,
  ])
  const photoOf = (address) => photos.get((address || "").toLowerCase())
  const presence = usePresence([
    ...people.map((a) => a.address),
    event.organizerAddress,
  ])
  const presenceOf = (address) => presence.get((address || "").toLowerCase())

  return (
    <HoverCard openDelay={250} closeDelay={150}>
      <HoverCardTrigger asChild>
        <li
          className={cn(
            "group relative flex items-start gap-2.5 px-3 py-2 transition-colors",
            "hover:bg-accent/50",
          )}
        >
          <div className="w-[2.875rem] shrink-0 pt-px text-right">
            <div className="text-[0.78125rem] font-semibold tabular-nums leading-tight text-foreground">
              {event.isAllDay ? t("calendar.allDayShort") : timeFmt.format(event.start)}
            </div>
            <div className="mt-0.5 text-[0.65625rem] leading-tight text-muted-foreground">
              {duration(event, t)}
            </div>
          </div>

          <span
            aria-hidden="true"
            {...(() => {
              const rail = railProps(event)
              return {
                className: cn("mt-0.5 w-[0.25rem] shrink-0 self-stretch rounded-full", rail.className),
                style: rail.style,
              }
            })()}
          />

          <div className="min-w-0 flex-1">
            <p
              className={cn(
                "truncate text-[0.78125rem] font-semibold leading-snug",
                event.isCancelled ? "text-muted-foreground" : "text-foreground",
              )}
            >
              {event.subject || t("calendar.noSubject")}
            </p>
            {/* Başkasının takviminden gelen etkinlik İŞARETLENİR. Kendi
                etkinliklerinle aynı listede karışmaları, "bu toplantı benim
                mi" sorusunu her satırda sordururdu. */}
            {event.owner && (
              <p className="mt-0.5 truncate text-[0.65625rem] font-medium text-brand-deep">
                {t("calendar.sharedOwner", { name: event.owner.name })}
              </p>
            )}
            <p className="mt-0.5 flex items-center gap-1 text-[0.6875rem] text-muted-foreground">
              <HugeiconsIcon
                icon={online ? Video01Icon : Location01Icon}
                className="size-3 shrink-0"
                strokeWidth={1.8}
              />
              <span className="truncate">{where}</span>
            </p>

            {people.length > 0 && (
              <div className="mt-1.5 flex items-center gap-1">
                {people.slice(0, 5).map((a) => (
                  <PersonAvatar
                    key={a.address || a.name}
                    name={a.name}
                    photo={photoOf(a.address)}
                    response={a.response}
                    presence={presenceOf(a.address)}
                    presenceLabel={
                      presenceOf(a.address) ? t(`calendar.presence.${presenceOf(a.address)}`) : undefined
                    }
                    className="size-6"
                  />
                ))}
                {people.length > 5 && (
                  <span className="grid size-6 place-items-center rounded-full bg-muted text-[0.5625rem] font-semibold text-muted-foreground">
                    +{people.length - 5}
                  </span>
                )}
              </div>
            )}
          </div>

          {/* Join sits on the row itself so it's one click from the list.
              Always visible while the meeting is live — that's when it matters
              and hunting for a hover target is the wrong ask. */}
          {event.joinUrl && (
            <a
              href={event.joinUrl}
              target="_blank"
              rel="noopener noreferrer"
              onClick={(e) => e.stopPropagation()}
              className={cn(
                "mt-0.5 shrink-0 rounded-full px-2 py-1 text-[0.65625rem] font-semibold transition",
                live
                  ? "bg-brand text-white shadow-sm hover:brightness-110"
                  : "bg-brand/10 text-brand-deep hover:bg-brand/20 focus-visible:opacity-100 [@media(hover:hover)]:opacity-0 [@media(hover:hover)]:group-hover:opacity-100",
              )}
            >
              {t("calendar.join")}
            </a>
          )}
        </li>
      </HoverCardTrigger>

      <HoverCardContent side="left" align="start" className="w-[21.5rem] p-0">
        <EventDetailCard event={event} live={live} />
      </HoverCardContent>
    </HoverCard>
  )
}

/**
 * The macOS Outlook event card: title with the calendar glyph, when and
 * where, Join / Chat, prepare-with-the-assistant, who invited me and whether
 * I answered, the first lines of the body, and who accepted.
 *
 * A separate component so its photo fetch (every attendee, not just the
 * row's five) runs only while the card is actually open.
 */
function EventDetailCard({ event, live }) {
  const { locale, t } = useLocale()
  const timeFmt = getDateTimeFormat(locale, OPTS_TIME)
  const [showAll, setShowAll] = useState(false)
  const online = event.isOnlineMeeting
  const people = uniqueAttendees(event)
  const accepted = people.filter((a) => a.response === "accepted").length
  // Yanıt gönderilince kart hemen değişir (takvim arkada yeniden okunur); etkinlik değişirse eski yanıt taşınmaz.
  const { busy, answer } = useRsvp()
  const [mine, setMine] = useState(null)
  const myResponse = (mine?.id === event.id ? mine.value : null) ?? event.myResponse
  const iOrganize = myResponse === "organizer"

  const photos = usePeoplePhotos([
    event.organizerAddress,
    ...people.slice(0, 12).map((a) => a.address),
  ])
  const photoOf = (address) => photos.get((address || "").toLowerCase())
  const presence = usePresence([
    ...people.map((a) => a.address),
    event.organizerAddress,
  ])
  const presenceOf = (address) => presence.get((address || "").toLowerCase())

  // Same state semantics as the rail, but rendered as a tinted chip: a
  // striped background under a striped-coloured icon made the glyph merge
  // into the pattern, and text-white on the muted grey was invisible in
  // light mode. A soft tint + full-strength glyph carries the state without
  // fighting it.
  const chip = event.isCancelled || myResponse === "declined"
    ? { className: "bg-muted text-muted-foreground" }
    : myResponse === "organizer" || myResponse === "accepted"
      ? { className: "bg-brand text-white" }
      : (() => {
          const tone = myResponse === "tentativelyAccepted" ? "var(--brand-via)" : ATTENTION
          return {
            style: {
              backgroundColor: `color-mix(in oklab, ${tone} 15%, transparent)`,
              color: tone,
            },
          }
        })()
  const needsAnswer = !iOrganize && !event.isCancelled &&
    (myResponse === "none" || myResponse === "notResponded")
  const responseText = iOrganize
    ? t("calendar.respOrganizer")
    : myResponse === "accepted"
      ? t("calendar.respAccepted")
      : myResponse === "tentativelyAccepted"
        ? t("calendar.respTentative")
        : myResponse === "declined"
          ? t("calendar.respDeclined")
          : t("calendar.respNone")

  function prepareWithAssistant() {
    // t(key, vars), never a .replace() chain — meeting subjects are free
    // text and String.replace expands $-patterns in its replacement.
    setPendingAsk({
      question: t("calendar.preparePrompt", {
        title: event.subject || t("calendar.noSubject"),
        date: getDateTimeFormat(locale, OPTS_DAY_FULL).format(event.start),
        time: event.isAllDay
          ? t("calendar.allDay")
          : `${timeFmt.format(event.start)} - ${timeFmt.format(event.end)}`,
        organizer: event.organizer || "—",
      }),
      // Meeting prep is office work, same routing as the mail draft-reply.
      agent: "tyro office",
    })
    requestOpenChat({ focusComposer: true })
  }

  return (
    <div className="text-[0.75rem]">
      <div className="p-3.5 pb-3">
        <div className="flex items-start gap-2.5">
          {/* The event's colour chip — same semantics as the rail beside the
              row, so the card and the list never disagree about state. */}
          <span
            aria-hidden="true"
            className={cn("mt-0.5 grid size-8 shrink-0 place-items-center rounded-full", chip.className)}
            style={chip.style}
          >
            <HugeiconsIcon icon={Calendar03Icon} className="size-4" strokeWidth={2} />
          </span>
          <p className="min-w-0 flex-1 text-[0.90625rem] font-semibold leading-snug">
            {event.subject || t("calendar.noSubject")}
          </p>
          {event.webLink && (
            <a
              href={event.webLink}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={t("calendar.openEvent")}
              title={t("calendar.openEvent")}
              className="grid size-6 shrink-0 place-items-center rounded-md text-muted-foreground transition hover:bg-accent/60 hover:text-foreground"
            >
              <HugeiconsIcon icon={SquareArrowExpand01Icon} className="size-3.5" strokeWidth={2} />
            </a>
          )}
        </div>

        <div className="mt-3 space-y-2">
          <div className="flex items-start gap-2 text-foreground/85">
            <HugeiconsIcon
              icon={Clock01Icon}
              className="mt-0.5 size-3.5 shrink-0 text-muted-foreground"
              strokeWidth={1.8}
            />
            <div className="min-w-0">
              <p className="[&::first-letter]:uppercase">
                {getDateTimeFormat(locale, OPTS_DAY_FULL).format(event.start)}
              </p>
              <p className="text-muted-foreground">
                {event.isAllDay
                  ? t("calendar.allDay")
                  : `${timeFmt.format(event.start)} - ${timeFmt.format(event.end)}`}
                {" · "}
                {duration(event, t)}
              </p>
            </div>
          </div>
          {(event.location || online) && (
            <div className="flex items-center gap-2 text-foreground/85">
              <HugeiconsIcon
                icon={online && !event.location ? Video01Icon : Location01Icon}
                className="size-3.5 shrink-0 text-muted-foreground"
                strokeWidth={1.8}
              />
              <span className="truncate">{event.location || t("calendar.teamsMeeting")}</span>
            </div>
          )}
        </div>

        {(event.joinUrl || event.organizerAddress) && (
          <div className="mt-3 flex items-center gap-2">
            {event.joinUrl && (
              <a
                href={event.joinUrl}
                target="_blank"
                rel="noopener noreferrer"
                className={cn(
                  "flex items-center gap-1.5 rounded-lg bg-brand px-3 py-1.5 text-[0.75rem] font-semibold text-white transition hover:brightness-110",
                  live && "shadow-md",
                )}
              >
                <HugeiconsIcon icon={Video01Icon} className="size-3.5" strokeWidth={2} />
                {t("calendar.join")}
              </a>
            )}
            {event.organizerAddress && !iOrganize && (
              // Teams' own deeplink: a chat with the organizer, which is what
              // Outlook's Sohbet button reaches for a meeting too.
              <a
                href={`https://teams.microsoft.com/l/chat/0/0?users=${encodeURIComponent(event.organizerAddress)}`}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-1.5 rounded-lg border border-border px-3 py-1.5 text-[0.75rem] font-semibold text-foreground/85 transition hover:bg-accent/60"
              >
                <HugeiconsIcon icon={BubbleChatIcon} className="size-3.5" strokeWidth={2} />
                {t("calendar.chat")}
              </a>
            )}
          </div>
        )}

        {/* Outlook offers "Prepare with Copilot" here; ours hands the meeting
            to the in-app assistant through the same pending-ask channel the
            voyage quick-ask uses. */}
        <button
          type="button"
          onClick={prepareWithAssistant}
          className="mt-2 flex w-full items-center justify-center gap-1.5 rounded-lg border border-brand/30 bg-brand/5 px-3 py-1.5 text-[0.75rem] font-semibold text-brand transition hover:bg-brand/10"
        >
          <HugeiconsIcon icon={AiChat02Icon} className="size-3.5" strokeWidth={2} />
          {t("calendar.prepare")}
        </button>
      </div>

      {(event.organizer || !iOrganize) && (
        <>
          <Separator />
          <div className="space-y-2.5 p-3.5 py-3">
            {event.organizer && (
              <div className="flex items-center gap-2">
                <PersonAvatar
                  name={event.organizer}
                  photo={photoOf(event.organizerAddress)}
                  response={null}
                  presence={presenceOf(event.organizerAddress)}
                  presenceLabel={
                    presenceOf(event.organizerAddress) ? t(`calendar.presence.${presenceOf(event.organizerAddress)}`) : undefined
                  }
                  className="size-7"
                />
                <span className="min-w-0 truncate text-foreground/85">
                  {iOrganize
                    ? t("calendar.respOrganizer")
                    : t("calendar.invitedYou").replace("{name}", event.organizer)}
                </span>
              </div>
            )}
            {!iOrganize && (
              <EventResponseRow
                event={event}
                needsAnswer={needsAnswer}
                responseText={responseText}
                busy={busy[event.id]}
                onAnswer={async (action) => {
                  if (await answer(event, action)) setMine({ id: event.id, value: RSVP_RESULT[action] })
                }}
              />
            )}
          </div>
        </>
      )}

      {event.bodyPreview && (
        <>
          <Separator />
          {/* Kırpma yerine kaydırma: üç satır çoğu davetin gündemini
              kesiyordu ve devamını görmenin yolu yoktu. */}
          <div className="max-h-[11.25rem] overflow-y-auto overscroll-contain p-3.5 py-3">
            <p className="whitespace-pre-line text-[0.71875rem] leading-relaxed text-muted-foreground">
              {event.bodyPreview}
            </p>
          </div>
        </>
      )}

      {people.length > 0 && (
        <>
          <Separator />
          <div className="p-3.5 py-3">
            <p className="flex items-center gap-1.5 font-medium text-foreground/85">
              <HugeiconsIcon
                icon={UserGroupIcon}
                className="size-3.5 text-muted-foreground"
                strokeWidth={1.8}
              />
              {t("calendar.acceptedCount").replace("{count}", String(accepted))}
            </p>
            <div className="mt-2 flex items-center gap-1.5">
              {people.slice(0, 6).map((a) => (
                <PersonAvatar
                  key={a.address || a.name}
                  name={a.name}
                  photo={photoOf(a.address)}
                  response={a.response}
                  presence={presenceOf(a.address)}
                  presenceLabel={
                    presenceOf(a.address) ? t(`calendar.presence.${presenceOf(a.address)}`) : undefined
                  }
                  className="size-7"
                />
              ))}
              {people.length > 6 && (
                <span className="text-[0.6875rem] text-muted-foreground">
                  {t("calendar.moreItems").replace("{count}", String(people.length - 6))}
                </span>
              )}
            </div>
            <button
              type="button"
              onClick={() => setShowAll((v) => !v)}
              aria-expanded={showAll}
              className="mt-2 text-[0.71875rem] font-semibold text-brand transition hover:underline"
            >
              {t(showAll ? "calendar.hideAll" : "calendar.showAll").replace(
                "{count}",
                String(people.length),
              )}
            </button>
            {showAll && (
              // KENDİ İÇİNDE kayar. 188 katılımcılı bir toplantıda liste
              // kartın altından taşıyordu ve dıştaki kutu o noktada
              // kaydırmıyordu — kullanıcı ilk on beş kişiden ötesini hiç
              // göremiyordu. Tavan 14rem: yaklaşık yedi satır, yani listenin
              // devamı olduğu görünüyor ama kart da yutulmuyor.
              <ul className="mt-1.5 max-h-56 space-y-1.5 overflow-y-auto overscroll-contain pr-1 [scrollbar-width:thin] [&::-webkit-scrollbar]:w-1.5 [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:bg-foreground/15">
                {people.map((a) => (
                  <li key={a.address || a.name} className="flex items-center gap-2">
                    <PersonAvatar
                      name={a.name}
                      photo={photoOf(a.address)}
                      response={a.response}
                      presence={presenceOf(a.address)}
                      presenceLabel={
                        presenceOf(a.address) ? t(`calendar.presence.${presenceOf(a.address)}`) : undefined
                      }
                      className="size-6"
                    />
                    <span className="min-w-0 truncate text-foreground/85">{a.name}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </>
      )}
    </div>
  )
}
