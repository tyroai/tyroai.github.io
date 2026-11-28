import { useMemo, useRef } from "react"
import { HugeiconsIcon } from "@hugeicons/react"
import BulbIcon from "@hugeicons/core-free-icons/BulbIcon"
import { PersonAvatar } from "@/components/common/PersonAvatar"
import { useCalendarEvents } from "@/hooks/useCalendarEvents"
import { useLocale } from "@/hooks/useLocale"
import { usePeoplePhotos } from "@/hooks/usePeoplePhotos"
import { firstName } from "@/lib/calendar/attendees"
import { addDays } from "@/lib/leaveDays"
import { toClock, toMinutes } from "@/features/calendar/lib/meeting"
import { keyToDay } from "@/features/calendar/lib/range"
import { clock, dayFull } from "../format"
import { busySpans, commonFree, timelineRange } from "./timelineModel"
import "./meetingTimeline.css"

const HOUR = 56
const STEP = 15
const MAX_PEOPLE = 5
const lower = (s) => String(s ?? "").toLowerCase()
const snap = (m) => Math.round(m / STEP) * STEP

/**
 * Toplantı penceresinin yan çizelgesi: seçilen günde senin toplantıların (adlarıyla), katılımcıların
 * meşgul saatleri (kişi başına ince sütun), herkesin boş olduğu aralıklar (yeşil) ve seçilen saat
 * (kutu). Saate basınca ya da kutuyu sürükleyince başlangıç oraya gelir (süre aynı, 15 dk adım);
 * kutu odaktayken ↑ ↓ 15 dk kaydırır. Formdaki tarih ve saat değişince çizelge kendiliğinden kayar.
 */
export function MeetingTimeline({ form, avail }) {
  const { t, locale } = useLocale()
  const { v, setFrom, minutes } = form
  const day = useMemo(() => keyToDay(v.date), [v.date])
  const end = useMemo(() => (day ? addDays(day, 1) : null), [day])
  const cal = useCalendarEvents(day, end, Boolean(day))
  const fromMin = toMinutes(v.from)
  const toMin = toMinutes(v.to)
  const { first, last } = timelineRange(fromMin, toMin)
  const y = (m) => ((m - first) / 60) * HOUR
  const height = ((last - first) / 60) * HOUR
  const mine = useMemo(
    () =>
      (cal.events ?? []).filter(
        (e) => !e.owner && !e.isAllDay && e.myResponse !== "declined" && e.showAs !== "free",
      ),
    [cal.events],
  )
  const others = v.people.slice(0, MAX_PEOPLE)
  const photos = usePeoplePhotos(others.map((p) => p.address))
  const sched = avail.sched
  const byAddress = useMemo(
    () => new Map((sched?.schedules ?? []).map((s) => [s.address, s])),
    [sched],
  )
  const schedPeople = useMemo(
    () =>
      sched
        ? [lower(form.me), ...v.people.map((p) => lower(p.address))]
            .map((a) => byAddress.get(a))
            .filter(Boolean)
        : [],
    [sched, byAddress, form.me, v.people],
  )
  const free = useMemo(
    () =>
      day
        ? commonFree({
            people: schedPeople,
            schedFrom: sched?.from ?? 0,
            day,
            events: mine,
            now: new Date(),
          })
        : [],
    [day, schedPeople, sched, mine],
  )
  const conflict = Boolean(avail.view?.busy?.length)
  const ownClash =
    fromMin != null &&
    toMin != null &&
    mine.some((e) => {
      const a = e.start.getHours() * 60 + e.start.getMinutes()
      const b = e.end.getHours() * 60 + e.end.getMinutes()
      return a < toMin && b > fromMin
    })
  const clash = conflict || ownClash

  // Sürükleme: başlangıç yalnız 15 dk adım değişince forma yazılır (her harekette çizim yok).
  const drag = useRef(null)
  const area = useRef(null)
  const minuteAt = (clientY) => {
    const box = area.current.getBoundingClientRect()
    return first + ((clientY - box.top) / HOUR) * 60
  }
  const moveTo = (m) => {
    const len = minutes ?? 30
    const next = Math.max(first, Math.min(last - len, snap(m)))
    if (next !== toMinutes(v.from)) setFrom(toClock(next))
  }
  const onAreaDown = (e) => {
    if (e.button !== 0 || e.target.closest(".mt-slot")) return
    moveTo(minuteAt(e.clientY) - (minutes ?? 30) / 2)
  }
  const onSlotDown = (e) => {
    if (e.button !== 0) return
    e.currentTarget.setPointerCapture(e.pointerId)
    drag.current = { grab: minuteAt(e.clientY) - (fromMin ?? 0) }
  }
  const onSlotMove = (e) => {
    if (!drag.current) return
    moveTo(minuteAt(e.clientY) - drag.current.grab)
  }
  const onSlotUp = () => (drag.current = null)
  const onKey = (e) => {
    if (fromMin == null) return
    if (e.key === "ArrowUp" || e.key === "ArrowDown") {
      e.preventDefault()
      moveTo(fromMin + (e.key === "ArrowUp" ? -STEP : STEP))
    }
  }
  // Sütunlar: saat · sen · katılımcılar (0 kişide `repeat(0, …)` geçersiz olurdu: dizilim JS'te).
  const columns = `3rem minmax(0, 1fr)${others.length ? ` repeat(${others.length}, 2rem)` : ""}`
  const hours = []
  for (let m = first; m < last; m += 60) hours.push(m)

  if (!day) return null
  return (
    <aside className="mt" aria-label={t("calendar.meet.tl.aria")}>
      <div className="mt-top">
        <span className="mt-day">{dayFull(day, locale)}</span>
        {fromMin != null && toMin != null && (
          <span className="mt-state" data-clash={clash ? "" : undefined}>
            {v.from}–{v.to} · {t(clash ? "calendar.meet.tl.conflict" : "calendar.meet.tl.clear")}
          </span>
        )}
      </div>
      <div className="mt-head" style={{ gridTemplateColumns: columns }}>
        <span className="mt-col-name">{t("calendar.meet.tl.you")}</span>
        {others.map((p) => (
          <span key={p.address} className="mt-face" title={p.name || p.address}>
            <PersonAvatar
              name={firstName(p) || p.address}
              photo={photos.get(lower(p.address))}
              className="mt-avatar"
            />
          </span>
        ))}
      </div>
      <div className="mt-scroll">
        <div
          ref={area}
          className="mt-area"
          style={{ height, "--mt-hour": `${HOUR}px`, gridTemplateColumns: columns }}
          onPointerDown={onAreaDown}
        >
          {hours.map((m) => (
            <span key={m} className="mt-hour" style={{ top: y(m) }}>
              {toClock(m)}
            </span>
          ))}
          {free.map((w) => (
            <span
              key={w.from}
              className="mt-free"
              style={{ top: y(w.from), height: y(w.to) - y(w.from) }}
              aria-hidden="true"
            />
          ))}
          <div className="mt-lane mt-lane-me">
            {mine.map((e) => {
              const a = e.start.getHours() * 60 + e.start.getMinutes()
              const b = e.end.getHours() * 60 + e.end.getMinutes()
              return (
                <span
                  key={e.id}
                  className="mt-ev"
                  style={{ top: y(a), height: Math.max(14, y(b) - y(a) - 2) }}
                  title={e.subject}
                  data-private=""
                >
                  <span className="mt-ev-t">{e.subject || "—"}</span>
                  {y(b) - y(a) >= 34 && (
                    <span className="mt-ev-time">
                      {clock(e.start, locale)}–{clock(e.end, locale)}
                    </span>
                  )}
                </span>
              )
            })}
          </div>
          {others.map((p) => (
            <div key={p.address} className="mt-lane mt-lane-p">
              {busySpans(byAddress.get(lower(p.address)), sched?.from ?? 0, day).map((s) => (
                <span
                  key={s.from}
                  className="mt-busy"
                  data-kind={s.kind}
                  style={{ top: y(s.from), height: y(s.to) - y(s.from) - 1 }}
                  title={t(`calendar.meet.tl.${s.kind}`)}
                />
              ))}
            </div>
          ))}
          {fromMin != null && toMin != null && toMin > fromMin && (
            <button
              type="button"
              className="mt-slot"
              data-clash={clash ? "" : undefined}
              data-short={y(toMin) - y(fromMin) < 34 ? "" : undefined}
              style={{ top: y(fromMin), height: Math.max(18, y(toMin) - y(fromMin)) }}
              onPointerDown={onSlotDown}
              onPointerMove={onSlotMove}
              onPointerUp={onSlotUp}
              onPointerCancel={onSlotUp}
              onKeyDown={onKey}
              aria-label={t("calendar.meet.tl.slot", { time: `${v.from}–${v.to}` })}
            >
              <span className="mt-slot-time">
                {v.from}–{v.to}
              </span>
              <span className="mt-slot-state">
                {t(clash ? "calendar.meet.tl.conflict" : "calendar.meet.tl.clear")}
              </span>
            </button>
          )}
        </div>
      </div>
      <p className="mt-hint">
        <HugeiconsIcon icon={BulbIcon} className="mt-hint-ico" aria-hidden="true" />
        <span>{t("calendar.meet.tl.hint")}</span>
      </p>
    </aside>
  )
}
