import { HugeiconsIcon } from "@hugeicons/react"
import Location01Icon from "@hugeicons/core-free-icons/Location01Icon"
import Target02Icon from "@hugeicons/core-free-icons/Target02Icon"
import Video01Icon from "@hugeicons/core-free-icons/Video01Icon"
import { PersonAvatar } from "@/components/common/PersonAvatar"
import { useLocale } from "@/hooks/useLocale"
import { joinInTeams } from "@/lib/teamsJoin"
import { usePeoplePhotos } from "@/hooks/usePeoplePhotos"
import { uniqueAttendees } from "@/lib/calendarPeople"
import { SuggestBlock } from "./SuggestBlock"
import { clock } from "./lib/planText"
import "./planBlock.css"

const FACES = 3
const SOON_MS = 15 * 60_000

function Faces({ event }) {
  const people = uniqueAttendees(event).slice(0, FACES)
  const photos = usePeoplePhotos(people.map((a) => a.address))
  const more = uniqueAttendees(event).length - people.length
  return (
    <span className="pb-faces" aria-hidden="true">
      {people.map((a) => (
        <PersonAvatar
          key={a.address || a.name}
          name={a.name}
          photo={photos.get((a.address || "").toLowerCase())}
          className="pb-face"
        />
      ))}
      {more > 0 && <span className="pb-face pb-face-more">+{more}</span>}
    </span>
  )
}

/**
 * Takvim ızgarasındaki tek kayıt. Yüksekliğe göre katman katman açılır: başlık + saat (her boyda),
 * yer ya da Teams (≥ 56 px), katılımcı yüzleri (≥ 84 px). Kartın tamamı ayrıntıyı açar; Katıl
 * bağlantısı ayrı (iç içe düğme olmasın diye kartın üstünde konumlanır).
 */
export function PlanBlock({ row, start, end, height, now, style, busy, onOpen, slot, act }) {
  const { t, locale } = useLocale()
  const time = `${clock(start, locale)}–${clock(end, locale)}`
  if (row.kind === "suggest")
    return (
      <SuggestBlock
        row={row}
        start={start}
        end={end}
        height={height}
        style={style}
        busy={busy}
        slot={slot}
        act={act}
      />
    )
  const e = row.event
  const focus = row.kind === "focus"
  const live = start <= now && end > now
  const soon = !live && start > now && start.getTime() - now.getTime() <= SOON_MS
  const past = end <= now
  const pending = e.myResponse === "notResponded"
  const where = e.isOnlineMeeting ? "Teams" : e.location
  return (
    <div
      className="pb"
      data-kind={row.kind}
      data-live={live ? "" : undefined}
      data-past={past ? "" : undefined}
      data-pending={pending ? "" : undefined}
      data-short={height < 40 ? "" : undefined}
      style={style}
      data-private=""
    >
      <button
        type="button"
        className="pb-hit"
        onClick={() => onOpen(row)}
        aria-label={`${row.title || "—"} · ${time}`}
      />
      <span className="pb-top">
        {focus && <HugeiconsIcon icon={Target02Icon} className="pb-ico" aria-hidden="true" />}
        <span className="pb-title">{row.title || "—"}</span>
        {/* Kısa kartta saat başlığın yanında; uzunda alt satırda aralık olarak. */}
        {height < 40 && !(e.joinUrl && (live || soon)) && (
          <span className="pb-time">{clock(start, locale)}</span>
        )}
      </span>
      {height >= 40 && (
        <span className="pb-sub">
          {live && <span className="pb-now">{t("plan.grid.now")}</span>}
          {pending && <span className="pb-pending">{t("plan.grid.pending")}</span>}
          <span className="pb-range">{time}</span>
        </span>
      )}
      {height >= 56 && where && !focus && (
        <span className="pb-where">
          <HugeiconsIcon
            icon={e.isOnlineMeeting ? Video01Icon : Location01Icon}
            className="pb-ico"
            aria-hidden="true"
          />
          <span>{where}</span>
        </span>
      )}
      {height >= 84 && !focus && (e.attendees?.length ?? 0) > 0 && <Faces event={e} />}
      {!focus && e.joinUrl && !past && height >= 32 && (
        <a
          href={e.joinUrl}
          target="_blank"
          rel="noopener noreferrer"
          onClick={(ev) => joinInTeams(ev, e.joinUrl, t)}
          className="pb-join"
          data-show={live || soon ? "" : undefined}
        >
          {t("plan.item.join")}
        </a>
      )}
    </div>
  )
}
