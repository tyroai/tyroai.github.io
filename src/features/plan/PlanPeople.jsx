import { PersonAvatar } from "@/components/common/PersonAvatar"
import { PersonPopover } from "@/components/common/PersonPopover"
import { useLocale } from "@/hooks/useLocale"
import { usePeoplePhotos } from "@/hooks/usePeoplePhotos"
import { uniqueAttendees } from "@/lib/calendarPeople"

const MAX = 5

/**
 * Toplantının kişileri tek avatar grubunda: ilk yüz düzenleyen (palet halkasıyla ayrışır), ardından
 * katılımcılar; düzenleyenin adı grubun yanında yazıyla. Her yüz kişi kartını açar; sığmayanlar
 * "+n" ile toplantının ayrıntısına gider.
 */
export function PlanPeople({ event, onMore }) {
  const { t } = useLocale()
  const same = (a, b) => Boolean(a) && Boolean(b) && a.toLowerCase() === b.toLowerCase()
  const guests = uniqueAttendees(event).filter((a) => !same(a.address, event.organizerAddress))
  const shown = guests.slice(0, MAX)
  const photos = usePeoplePhotos([event.organizerAddress, ...shown.map((a) => a.address)])
  const photoOf = (address) => photos.get((address || "").toLowerCase())
  const organizer = event.organizer
    ? { name: event.organizer, address: event.organizerAddress }
    : null
  if (!organizer && guests.length === 0) return null
  return (
    <div className="pl-people" role="group" aria-label={t("plan.people.label")}>
      <span className="pl-stack">
        {organizer && (
          <PersonPopover person={organizer}>
            {(trigger) => (
              <button
                type="button"
                className="pl-face"
                data-organizer=""
                aria-label={`${organizer.name} · ${t("plan.people.organizer")}`}
                {...trigger}
              >
                <PersonAvatar
                  name={organizer.name}
                  photo={photoOf(organizer.address)}
                  className="pl-avatar"
                />
              </button>
            )}
          </PersonPopover>
        )}
        {shown.map((a) => (
          <PersonPopover key={a.address || a.name} person={{ name: a.name, address: a.address }}>
            {(trigger) => (
              <button type="button" className="pl-face" aria-label={a.name} {...trigger}>
                <PersonAvatar
                  name={a.name}
                  photo={photoOf(a.address)}
                  response={a.response}
                  className="pl-avatar"
                />
              </button>
            )}
          </PersonPopover>
        ))}
        {guests.length > MAX && (
          <button
            type="button"
            className="pl-face pl-face-more"
            onClick={onMore}
            aria-label={t("plan.people.more", { n: guests.length - MAX })}
          >
            +{guests.length - MAX}
          </button>
        )}
      </span>
      {organizer && (
        <span className="pl-people-note">
          <strong>{organizer.name}</strong> · {t("plan.people.organizer")}
        </span>
      )}
    </div>
  )
}
