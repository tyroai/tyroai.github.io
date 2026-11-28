import { useMemo, useRef, useState } from "react"
import { useLocale } from "@/hooks/useLocale"
import { localDayKey } from "@/lib/todo"
import { WORK_HOURS } from "@/lib/workHours"
import { CelebrationIcon } from "./CelebrationIcon"
import { PlanBlock } from "./PlanBlock"
import { HolidayBand } from "./PlanHolidays"
import { SlotMenu } from "./SlotMenu"
import { useWidth } from "./hooks/useWidth"
import { celebrationText } from "./lib/celebrationText"
import { layoutLanes } from "./lib/planSuggest"
import { clock, loadText, weekdayShort } from "./lib/planText"
import "./planGrid.css"

const FROM = 8
const TO = 19
const HOUR = 72
const CHIPS = 3
// Gün sütununun en dar okunur eni ve saat sütunu: hafta sığmazsa seçili günden üç gün.
const COL_MIN = 96
const HOURS_COL = 56
const FEW = 3
const SPAN = (TO - FROM) * HOUR
const minuteOf = (d) => d.getHours() * 60 + d.getMinutes()
const top = (d) => ((minuteOf(d) - FROM * 60) / 60) * HOUR
const clamp = (v) => Math.max(0, Math.min(SPAN, v))

/** Boş alandaki imleç: yarım saate yuvarlanmış başlangıç (gün başından dakika). */
function slotMinute(e) {
  const box = e.currentTarget.getBoundingClientRect()
  const y = Math.max(0, Math.min(SPAN - 1, e.clientY - box.top))
  return FROM * 60 + Math.floor(y / (HOUR / 2)) * 30
}
const hm = (m) =>
  `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`

/**
 * Takvim görünümü: saat ızgarası (saat başına 72 px, yarım saat çizgili). Kayıtlar zengin kartlar
 * (`PlanBlock`); boş bir saate basınca küçük menü açılır (o saatte toplantı ya da o güne görev),
 * imlecin altındaki yarım saat hayalet olarak görünür (DOM'a doğrudan yazılır: her harekette React çizimi yok).
 */
export function PlanGrid({
  data,
  now,
  act,
  slot,
  only,
  strip,
  onPick,
  onOpen,
  onSlot,
  onTask,
  onHolidays,
}) {
  const { t, locale } = useLocale()
  const [menu, setMenu] = useState(null)
  const hours = useMemo(() => Array.from({ length: TO - FROM }, (_, i) => FROM + i), [])
  // Dar kap (tablet dikey, kenar paneli açık): hafta sığmazsa seçili günden üç gün, günler şeritte.
  const box = useRef(null)
  const width = useWidth(box)
  const cells = data.week.cells
  const few = !only && cells.length > FEW && width < Math.min(cells.length, 5) * COL_MIN + HOURS_COL
  const shown = useMemo(() => {
    if (only) return cells.filter((c) => c.key === only)
    if (!few) return cells
    const at = Math.max(
      0,
      cells.findIndex((c) => c.key === data.dayKey),
    )
    const from = Math.min(at, cells.length - FEW)
    return cells.slice(from, from + FEW)
  }, [cells, only, few, data.dayKey])
  const picked = only ?? (few ? data.dayKey : null)
  const cols = useMemo(
    () =>
      shown.map((c) => {
        const rows = data.allSections.find((s) => s.key === c.key)?.rows ?? []
        const timed = rows
          .filter((r) => r.kind === "meeting" || r.kind === "focus" || r.kind === "suggest")
          .map((r) => {
            const span = r.kind === "suggest" ? r.suggestion : r.event
            return { row: r, start: span.start, end: span.end }
          })
        return {
          cell: c,
          // Resmî tatil çip değil, saat ızgarasında mesai boyu bant (aşağıda).
          chips: rows.filter(
            (r) =>
              !r.holiday &&
              ["allDay", "myLeave", "task", "teamLeave", "celebration"].includes(r.kind),
          ),
          holiday: rows.find((r) => r.holiday)?.holiday ?? null,
          blocks: layoutLanes(timed),
        }
      }),
    [shown, data.allSections],
  )
  const nowKey = localDayKey(now)
  const nowTop = top(now)
  const ghostMove = (e) => {
    const ghost = e.currentTarget.querySelector(".pg-ghost")
    if (!ghost || e.target !== e.currentTarget) return ghost?.removeAttribute("data-on")
    const m = slotMinute(e)
    ghost.style.transform = `translateY(${((m - FROM * 60) / 60) * HOUR}px)`
    ghost.textContent = `+ ${hm(m)}`
    ghost.setAttribute("data-on", "")
  }
  const ghostOut = (e) => e.currentTarget.querySelector(".pg-ghost")?.removeAttribute("data-on")
  return (
    <>
      {/* Telefon ve dar kap: hafta sığmaz; günler şeritte, seçili gün(ler) aşağıda. */}
      {(strip || few) && (
        <div
          className="pg-strip"
          role="group"
          aria-label={t("plan.week.aria")}
          style={{ "--pg-strip": data.week.cells.length }}
        >
          {data.week.cells.map((c) => (
            <button
              key={c.key}
              type="button"
              className="pg-strip-day"
              aria-pressed={c.key === picked}
              data-today={c.today ? "" : undefined}
              data-plan-drop={c.key}
              onClick={() => onPick(c.key)}
            >
              <span className="pg-strip-wd">{weekdayShort(c.date, locale)}</span>
              <span className="pg-strip-n">{c.date.getDate()}</span>
              <span
                className="pg-strip-dot"
                data-on={c.load.minutes > 0 ? "" : undefined}
                data-off={c.load.off ? "" : undefined}
                aria-hidden="true"
              />
            </button>
          ))}
        </div>
      )}
      <div
        ref={box}
        className="pg"
        role="group"
        aria-label={t("plan.grid.aria")}
        aria-busy={data.loading}
        style={{ "--pg-cols": cols.length, "--pg-hour": `${HOUR}px` }}
      >
        <div className="pg-head">
          <span />
          {cols.map(({ cell: c, chips }) => (
            <div key={c.key} className="pg-day" data-today={c.today ? "" : undefined}>
              {/* Şerit varken gün zaten üstte seçili: sütun başlığı tekrar etmez. */}
              {!strip && (
                <button type="button" className="pg-day-btn" onClick={() => onPick(c.key)}>
                  <span className="pg-day-wd">{weekdayShort(c.date, locale)}</span>
                  <span className="pg-day-num">{c.date.getDate()}</span>
                  {!data.loading && (
                    <span className="pg-day-load">
                      {c.load.off
                        ? t("plan.day.off")
                        : c.load.minutes
                          ? loadText(t, c.load.minutes)
                          : ""}
                    </span>
                  )}
                </button>
              )}
              <div className="pg-chips" data-private="">
                {chips.slice(0, CHIPS).map((r) => {
                  const own = r.kind === "myLeave"
                  const leave = own || (r.kind === "allDay" && r.event.showAs === "oof")
                  const cele = r.kind === "celebration" ? celebrationText(r, t) : null
                  const label = cele
                    ? cele.title
                    : r.holiday
                      ? t(`widgets.holiday.name.${r.holiday.key}`)
                      : own
                        ? r.title || t("plan.leave.fallback")
                        : leave
                          ? t("plan.item.leave")
                          : r.title
                  const kind =
                    r.kind === "task" || r.kind === "teamLeave" || r.kind === "celebration"
                      ? r.kind
                      : r.holiday
                        ? "holiday"
                        : leave
                          ? "leave"
                          : "allDay"
                  return (
                    <button
                      key={r.id}
                      type="button"
                      className="pg-chip"
                      data-kind={kind}
                      data-pending={r.pending ? "" : undefined}
                      title={cele ? cele.full : label}
                      aria-label={cele ? cele.full : undefined}
                      disabled={Boolean(r.holiday) || Boolean(r.person)}
                      onClick={() => onOpen(r)}
                    >
                      {cele && <CelebrationIcon row={r} className="pg-chip-ico" />}
                      {label}
                    </button>
                  )
                })}
                {chips.length > CHIPS && (
                  <span className="pg-chip pg-chip-more">
                    {t("plan.grid.more", { n: chips.length - CHIPS })}
                  </span>
                )}
              </div>
            </div>
          ))}
        </div>
        <div className="pg-body">
          <div className="pg-hours" aria-hidden="true">
            {hours.map((h) => (
              <span key={h}>{String(h).padStart(2, "0")}:00</span>
            ))}
          </div>
          {cols.map(({ cell: c, blocks, holiday }) => (
            <div
              key={c.key}
              className="pg-col"
              data-plan-drop={c.key}
              data-today={c.today ? "" : undefined}
              data-off={c.load.off ? "" : undefined}
              style={{ height: SPAN }}
              onPointerMove={ghostMove}
              onPointerLeave={ghostOut}
              onClick={(e) => {
                if (e.target !== e.currentTarget) return
                const m = slotMinute(e)
                const box = e.currentTarget.getBoundingClientRect()
                setMenu({
                  key: c.key,
                  minute: m,
                  x: e.clientX - box.left,
                  y: ((m - FROM * 60) / 60) * HOUR + HOUR / 2,
                  label: `${weekdayShort(c.date, locale)} ${c.date.getDate()} · ${hm(m)}`,
                })
              }}
              title={t("plan.slot.hint")}
            >
              {menu?.key === c.key && (
                <SlotMenu
                  at={menu}
                  onClose={() => setMenu(null)}
                  onMeeting={onSlot}
                  onTask={onTask}
                />
              )}
              <span className="pg-ghost" aria-hidden="true" />
              {holiday && (
                <HolidayBand
                  holiday={holiday}
                  top={((holiday.eve ? WORK_HOURS.eveFrom : WORK_HOURS.from) - FROM) * HOUR + 1}
                  bottom={(WORK_HOURS.to - FROM) * HOUR - 2}
                  onOpen={() => onHolidays(c.date.getFullYear())}
                />
              )}
              {c.key === nowKey && nowTop > 0 && nowTop < SPAN && (
                <span
                  className="pg-now"
                  style={{ top: nowTop }}
                  aria-hidden="true"
                  title={clock(now, locale)}
                />
              )}
              {!data.loading &&
                blocks.map(({ item, lane, lanes }) => {
                  const y = clamp(top(item.start))
                  const h = Math.max(26, clamp(top(item.end)) - y - 3)
                  return (
                    <PlanBlock
                      key={item.row.id}
                      row={item.row}
                      start={item.start}
                      end={item.end}
                      height={h}
                      now={now}
                      busy={item.row.kind === "suggest" && act.busy === item.row.suggestion.id}
                      onOpen={onOpen}
                      slot={slot}
                      act={act}
                      style={{
                        top: y + 1,
                        height: h,
                        left: `calc(${(lane / lanes) * 100}% + 4px)`,
                        width: `calc(${100 / lanes}% - 8px)`,
                      }}
                    />
                  )
                })}
            </div>
          ))}
        </div>
      </div>
    </>
  )
}
