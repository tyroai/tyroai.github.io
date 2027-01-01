import { useRef, useState } from "react"
import RepeatIcon from "@hugeicons/core-free-icons/RepeatIcon"
import Video01Icon from "@hugeicons/core-free-icons/Video01Icon"
import { RecordPaper } from "@/components/record-window/RecordFrame"
import { RecordHeader, RecordOwner, RecordTag } from "@/components/record-window/RecordHeader"
import { RecordInfoList } from "@/components/record-window/RecordInfoList"
import { PersonCard } from "@/components/common/PersonCard"
import { useLocale } from "@/hooks/useLocale"
import { EventActions } from "./EventActions"
import { EventAttendees } from "./EventAttendees"
import { ResponseValue } from "./EventResponse"
import { EventWhen } from "./EventWhen"
import { useEventDetail } from "./useEventDetail"
import "./eventDetail.css"

export function EventDetailCard({ event, live, onAnswered }) {
  const { t } = useLocale()
  const d = useEventDetail(event, { live, onAnswered })
  const { now, state, ended, soon, online, people, iOrganize, agenda, place, photoOf, presenceOf } =
    d
  const organizerPresence = presenceOf(event.organizerAddress)

  const [who, setWhoState] = useState(null)
  const rootRef = useRef(null)
  const [minH, setMinH] = useState(0)
  const setWho = (next) => {
    const h = rootRef.current?.offsetHeight ?? 0
    setMinH((m) => Math.max(m, h))
    setWhoState(next)
  }

  if (who) {
    return (
      <div ref={rootRef} style={minH ? { minHeight: minH } : undefined}>
        <PersonCard
          person={who}
          onBack={() => setWho(null)}
          backLabel={t("person.backToMeeting")}
          focusBack
        />
      </div>
    )
  }

  const tags = [
    online && (
      <RecordTag key="online" icon={Video01Icon} tone="brand">
        {t("calendar.teamsMeeting")}
      </RecordTag>
    ),
    event.seriesMasterId && (
      <RecordTag key="series" icon={RepeatIcon} plain>
        {t("calendar.detail.recurring")}
      </RecordTag>
    ),
  ].filter(Boolean)

  const rows = [
    !iOrganize && {
      key: "response",
      label: t("calendar.detail.response"),
      wide: d.canAnswer || undefined,
      value: <ResponseValue event={event} detail={d} />,
    },
    place && {
      key: "location",
      label: t("calendar.detail.location"),
      value: place,
      wide: place.length > 36,
    },
    event.owner?.name && {
      key: "calendar",
      label: t("calendar.detail.calendar"),
      value: t("calendar.sharedOwner", { name: event.owner.name }),
    },
    agenda && {
      key: "agenda",
      label: t("calendar.detail.agenda"),
      wide: true,
      value: (
        <span
          className="ev-agenda"
          tabIndex={0}
          role="region"
          aria-label={t("calendar.detail.agenda")}
        >
          {agenda}
        </span>
      ),
    },
    people.length > 0 && {
      key: "people",
      label: t("calendar.attendees", { count: people.length }),
      wide: true,
      value: (
        <EventAttendees
          people={people}
          organizerAddress={event.organizerAddress}
          photoOf={photoOf}
          presenceOf={presenceOf}
          onPerson={setWho}
        />
      ),
    },
  ].filter(Boolean)

  return (
    <div ref={rootRef} style={minH ? { minHeight: minH } : undefined}>
      <RecordPaper className="ev-sheet">
        { }
        <RecordHeader
          title={event.subject || t("calendar.noSubject")}
          titleAs="h2"
          tags={tags.length ? tags : null}
          personal
        >
          <RecordOwner
            name={event.organizer}
            photo={photoOf(event.organizerAddress)}
            presence={organizerPresence}
            presenceLabel={
              organizerPresence ? t(`calendar.presence.${organizerPresence}`) : undefined
            }
            role={t(iOrganize ? "calendar.detail.organizerYou" : "calendar.att.organizer")}
            onOpen={
              iOrganize
                ? undefined
                : () => setWho({ name: event.organizer, address: event.organizerAddress })
            }
            openTitle={t("person.openCard", { name: event.organizer })}
            className="ev-owner"
          />
        </RecordHeader>

        <EventWhen event={event} state={state} now={now} />

        <RecordInfoList rows={rows} personal />

        {
}
        <div className="ev-bar">
          <EventActions
            event={event}
            soon={soon}
            ended={ended}
            iOrganize={iOrganize}
            onPrepare={d.prepare}
          />
        </div>
      </RecordPaper>
    </div>
  )
}
