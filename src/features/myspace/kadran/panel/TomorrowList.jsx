import { useState } from "react"
import { useIsMobile } from "@/hooks/use-mobile"
import { useLocale } from "@/hooks/useLocale"
import { EventSidePreview } from "../../EventSidePreview"
import { clock } from "../lib/kadranText"

/**
 * Özet'in "Yarın" listesi (gün bitince ya da bugün iş kalmayınca): sıradaki iş gününün (yarın; Cuma
 * akşamı ve hafta sonu Pazartesi — başlık `label`) ilk toplantıları ve o güne teslim işler. Toplantı satırı Sıradaki'ninki gibi uygulamanın önizlemesini açar
 * (`EventSidePreview`: katılımcılar, konum, gövde, Katıl): üstünde durunca ya da adına basınca;
 * telefonda önizleme yok.
 */
export function TomorrowList({ label, meetings, tasks }) {
  const { t } = useLocale()
  if (!meetings.length && !tasks.length) return null
  return (
    <div className="kd-up">
      <span className="kd-eyebrow">{label ?? t("kadran.up.tomorrow")}</span>
      <ol className="kd-rail kd-rail-c">
        {meetings.map((e) => (
          <MeetingRow key={e.id} event={e} />
        ))}
        {tasks.slice(0, 3).map((x) => (
          <li key={x.id} className="kd-row" data-kind="task">
            <span className="kd-tm">{t("kadran.up.due")}</span>
            <span className="kd-node" aria-hidden="true" />
            <span className="kd-main">
              <b data-private="">{x.title}</b>
              <span>{t("kadran.up.todo")}</span>
            </span>
          </li>
        ))}
      </ol>
      {tasks.length > 3 && (
        <span className="kd-up-more">{t("kadran.up.more", { n: tasks.length - 3 })}</span>
      )}
    </div>
  )
}

function MeetingRow({ event: e }) {
  const mobile = useIsMobile()
  const [open, setOpen] = useState(false)
  const row = (wrap, hover) => (
    <li {...hover} className="kd-row" data-kind="meet">
      <span className="kd-tm num">
        {clock(e.start)}
        <span>{clock(e.end)}</span>
      </span>
      <span className="kd-node" aria-hidden="true" />
      <span className="kd-main">
        {wrap ? (
          wrap(
            <button type="button" className="kd-main-b" aria-haspopup="dialog">
              <b data-private="">{e.subject}</b>
            </button>,
          )
        ) : (
          <b data-private="">{e.subject}</b>
        )}
        <span>{e.location || (e.isOnlineMeeting ? "Teams" : "")}</span>
      </span>
    </li>
  )
  if (mobile) return row(null, null)
  return (
    <EventSidePreview event={e} open={open} onOpenChange={setOpen} mobile={false}>
      {(wrap, hover) => row(wrap, hover)}
    </EventSidePreview>
  )
}
