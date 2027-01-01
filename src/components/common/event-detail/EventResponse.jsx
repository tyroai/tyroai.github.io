import { HugeiconsIcon } from "@hugeicons/react"
import Cancel01Icon from "@hugeicons/core-free-icons/Cancel01Icon"
import HelpCircleIcon from "@hugeicons/core-free-icons/HelpCircleIcon"
import Loading03Icon from "@hugeicons/core-free-icons/Loading03Icon"
import Tick02Icon from "@hugeicons/core-free-icons/Tick02Icon"
import { useLocale } from "@/hooks/useLocale"
import { RSVP_ACTIONS } from "@/lib/calendarInvites"
import { responseKey, responseTone } from "./eventFormat"

const ICON = { accept: Tick02Icon, tentativelyAccept: HelpCircleIcon, decline: Cancel01Icon }
const LABEL = {
  accept: "myspace.invite.accept",
  tentativelyAccept: "myspace.invite.tentative",
  decline: "myspace.invite.decline",
}
const TONE = { accept: "success", tentativelyAccept: "warning", decline: "danger" }

export function EventResponse({ pending, onAnswer }) {
  const { t } = useLocale()
  return (
    <div className="ev-rsvp" role="group" aria-label={t("calendar.detail.response")}>
      {RSVP_ACTIONS.map((action) => (
        <button
          key={action}
          type="button"
          className="rw-btn"
          data-tone={TONE[action]}
          disabled={Boolean(pending)}
          onClick={(e) => {
            e.stopPropagation()
            onAnswer(action)
          }}
        >
          <HugeiconsIcon
            icon={pending === action ? Loading03Icon : ICON[action]}
            className={pending === action ? "animate-spin motion-reduce:animate-none" : undefined}
            strokeWidth={2.2}
            aria-hidden="true"
          />
          <span>{t(LABEL[action])}</span>
        </button>
      ))}
    </div>
  )
}

export function ResponseValue({ event, detail }) {
  const { t } = useLocale()
  const { response, needsAnswer, canAnswer, pending, onAnswer } = detail
  return (
    <>
      <span className="ev-resp" data-tone={responseTone(response, event.isCancelled)}>
        {t(responseKey(response))}
        {event.webLink && needsAnswer && !canAnswer && (
          <>
            {
}
            {"\u2002"}
            <a
              href={event.webLink}
              target="_blank"
              rel="noopener noreferrer"
              className="ev-rsvp-link"
            >
              {t("calendar.rsvp")}
            </a>
          </>
        )}
      </span>
      {canAnswer && <EventResponse pending={pending} onAnswer={onAnswer} />}
    </>
  )
}
