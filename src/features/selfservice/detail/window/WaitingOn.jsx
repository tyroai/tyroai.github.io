import { PersonAvatar } from "@/components/common/PersonAvatar"
import { useLocale } from "@/hooks/useLocale"
import { usePeoplePhotos } from "@/hooks/usePeoplePhotos"
import { countText, day } from "../../kinds"
import { daysWaiting } from "../../lib/waitingOn"
import { useWaitingOn } from "../useWaitingOn"

function sinceText(since, t, locale) {
  const n = daysWaiting(since)
  if (n === null) return null
  if (n === 0) return t("selfService.waiting.today")
  return t("selfService.waiting.since", {
    date: day(since, locale),
    days: countText(t, locale, "selfService.days", n),
  })
}

/**
 * "Şu an kimin onayında": incelemedeki kaydın ERP iş akışındaki açık işi (kişi, geldiği gün).
 * Okuma birkaç saniye sürebilir: pencere beklemez, satır kendi içinde dolar. Kişi bulunamaz ya da
 * okunamazsa öyle söyler, tahmin göstermez.
 */
export function WaitingOn({ record }) {
  const { t, locale } = useLocale()
  const { status, rows: people } = useWaitingOn(record.kind, record.id)
  const photos = usePeoplePhotos(people.map((p) => p.email).filter(Boolean))
  const message =
    status === "loading"
      ? t("selfService.waiting.loading")
      : status === "error"
        ? t("selfService.waiting.error")
        : people.length === 0
          ? t("selfService.waiting.none")
          : null
  return (
    <div className="rw-wait" role="status">
      {message ? (
        <p className="rw-wait-note" data-loading={status === "loading" ? "" : undefined}>
          {message}
        </p>
      ) : (
        <>
          <p className="rw-wait-note">
            {t(people.length > 1 ? "selfService.waiting.titleMany" : "selfService.waiting.title")}
          </p>
          <ul>
            {people.map((p) => (
              <li key={p.email || p.name} className="rw-wait-person">
                <PersonAvatar
                  name={p.name}
                  photo={photos.get(p.email)}
                  className="size-9 [&>span:first-of-type]:text-xs"
                />
                <span className="rw-wait-text">
                  <span lang="tr" className="rw-wait-name">
                    {p.name}
                  </span>
                  <span className="rw-wait-note">{sinceText(p.since, t, locale)}</span>
                </span>
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  )
}
