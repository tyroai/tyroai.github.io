import { useEffect, useMemo, useRef, useState } from "react"
import Calendar03Icon from "@hugeicons/core-free-icons/Calendar03Icon"
import Clock01Icon from "@hugeicons/core-free-icons/Clock01Icon"
import { CalendarMonthGrid } from "@/components/common/CalendarMonthGrid"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { useLocale } from "@/hooks/useLocale"
import { startOfDay } from "@/lib/leaveDays"
import { toClock, toMinutes, wallTime } from "@/features/calendar/lib/meeting"
import { dayKey, keyToDay } from "@/features/calendar/lib/range"
import { clock, dayFull } from "../format"
import "./meetingWhen.css"

const STEP = 15
const FIRST = 6 * 60
const LAST = 22 * 60

/** Açılışta ay: seçili gün (her açılış taze; içerik kapanınca sökülür). */
function DateBody({ value, onPick }) {
  const [month, setMonth] = useState(() => value)
  const step = (n) => setMonth((m) => new Date(m.getFullYear(), m.getMonth() + n, 1))
  return (
    <CalendarMonthGrid
      visibleMonth={month}
      onPrev={() => step(-1)}
      onNext={() => step(1)}
      selectedDay={value}
      onSelectDay={onPick}
      picker
      minDay={startOfDay(new Date())}
    />
  )
}

/** 15 dakikalık saat listesi; açılışta seçili saat ortada ve odakta. `after`: bitişte süre yazılır. */
function TimeList({ value, after, date, onPick }) {
  const { t, locale } = useLocale()
  const list = useRef(null)
  const options = useMemo(() => {
    const out = []
    const from = after != null ? after + STEP : FIRST
    for (let m = from; m <= LAST; m += STEP) out.push(m)
    return out
  }, [after])
  useEffect(() => {
    const el = list.current?.querySelector('[aria-selected="true"]') ?? list.current?.firstChild
    el?.scrollIntoView({ block: "center" })
    el?.focus({ preventScroll: true })
  }, [])
  const label = (m) => {
    const at = wallTime(date, toClock(m))
    return at ? clock(at, locale) : toClock(m)
  }
  const duration = (m) => {
    const d = m - after
    const h = Math.floor(d / 60)
    const r = d % 60
    return h && r
      ? t("plan.load.hm", { h, m: r })
      : h
        ? t("plan.load.h", { h })
        : t("plan.load.m", { m: r })
  }
  const onKey = (e) => {
    if (e.key !== "ArrowDown" && e.key !== "ArrowUp") return
    e.preventDefault()
    const items = [...list.current.children]
    const i = items.indexOf(document.activeElement)
    const next =
      items[Math.max(0, Math.min(items.length - 1, i + (e.key === "ArrowDown" ? 1 : -1)))]
    next?.focus()
    next?.scrollIntoView({ block: "nearest" })
  }
  return (
    <div ref={list} className="mw-times" role="listbox" onKeyDown={onKey}>
      {options.map((m) => (
        <button
          key={m}
          type="button"
          role="option"
          aria-selected={m === value}
          className="mw-time"
          onClick={() => onPick(toClock(m))}
        >
          <span>{label(m)}</span>
          {after != null && <span className="mw-time-len">{duration(m)}</span>}
        </button>
      ))}
    </div>
  )
}

/**
 * Toplantının tarih ve saatleri: tarayıcının eski kutuları yerine uygulamanın seçicileri — tarih
 * açılır ay takviminde (ortak `CalendarMonthGrid`), başlangıç ve bitiş 15 dakikalık listede (bitişte
 * süre yazar). Başlangıç kayınca bitiş süreyi korur (`setFrom`). `Tile`: formun alan karosu
 * (çağıran verir; özellikler arası doğrudan bağ yok).
 */
export function MeetingWhen({ form, timeError, Tile: FieldTile }) {
  const { t, locale } = useLocale()
  const { v, set, setFrom, idBase } = form
  const [open, setOpen] = useState(null)
  const day = keyToDay(v.date)
  const fromMin = toMinutes(v.from)
  const toMin = toMinutes(v.to)
  const show = (hm) => {
    const at = wallTime(v.date, hm)
    return at ? clock(at, locale) : hm
  }
  const toggle = (name) => (o) => setOpen(o ? name : null)
  return (
    <div className="cal-meet-when">
      <Popover open={open === "date"} onOpenChange={toggle("date")}>
        <PopoverTrigger asChild>
          <FieldTile
            icon={Calendar03Icon}
            label={t("calendar.meet.date")}
            value={day ? dayFull(day, locale) : ""}
            open={open === "date"}
            aria-label={`${t("calendar.meet.pickDate")}: ${day ? dayFull(day, locale) : ""}`}
          />
        </PopoverTrigger>
        <PopoverContent align="start" className="mw-pop mw-date">
          <DateBody
            value={day}
            onPick={(d) => {
              set({ date: dayKey(d) })
              setOpen(null)
            }}
          />
        </PopoverContent>
      </Popover>
      <FieldTile
        as="div"
        icon={Clock01Icon}
        label={`${t("calendar.meet.start")} – ${t("calendar.meet.end")}`}
        state={timeError ? "error" : null}
        open={open === "from" || open === "to"}
      >
        <span className="mw-range">
          <Popover open={open === "from"} onOpenChange={toggle("from")}>
            <PopoverTrigger asChild>
              <button
                type="button"
                className="mw-chip"
                aria-label={`${t("calendar.meet.pickStart")}: ${show(v.from)}`}
              >
                {show(v.from)}
              </button>
            </PopoverTrigger>
            <PopoverContent align="start" className="mw-pop">
              <TimeList
                value={fromMin}
                date={v.date}
                onPick={(hm) => {
                  setFrom(hm)
                  setOpen(null)
                }}
              />
            </PopoverContent>
          </Popover>
          <span className="mw-dash" aria-hidden="true">
            –
          </span>
          <Popover open={open === "to"} onOpenChange={toggle("to")}>
            <PopoverTrigger asChild>
              <button
                id={`${idBase}-to`}
                type="button"
                className="mw-chip"
                aria-invalid={timeError || undefined}
                aria-describedby={timeError ? `${idBase}-time-err` : undefined}
                aria-label={`${t("calendar.meet.pickEnd")}: ${show(v.to)}`}
              >
                {show(v.to)}
              </button>
            </PopoverTrigger>
            <PopoverContent align="start" className="mw-pop">
              <TimeList
                value={toMin}
                after={fromMin}
                date={v.date}
                onPick={(hm) => {
                  set({ to: hm })
                  setOpen(null)
                }}
              />
            </PopoverContent>
          </Popover>
        </span>
      </FieldTile>
    </div>
  )
}
