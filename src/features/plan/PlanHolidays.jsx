import { useLocale } from "@/hooks/useLocale"
import { TR_HOLIDAYS } from "@/lib/holidays"
import { addDays } from "@/lib/leaveDays"
import { dayShort, weekdayLong } from "./lib/planText"
import "./planHoliday.css"

const dayOf = (key) => new Date(`${key}T00:00:00`)

/** Yılın resmî tatilleri: ad, gün, tarih aralığı, varsa arife. "Tatil listesini gör" bunu açar. */
export function HolidayList({ year }) {
  const { t, locale } = useLocale()
  const list = TR_HOLIDAYS.filter((h) => h.start.startsWith(String(year)))
  return (
    <div className="pd ph">
      <p className="pd-kind">{t("plan.legend.holiday")}</p>
      <h3 className="pd-title">{t("plan.holidays.title", { year })}</h3>
      <ul className="ph-list">
        {list.map((h) => {
          const from = dayOf(h.start)
          const to = addDays(from, h.days - 1)
          const range =
            h.days > 1
              ? `${dayShort(from, locale)} – ${dayShort(to, locale)}`
              : dayShort(from, locale)
          return (
            <li key={h.start}>
              <strong>{t(`widgets.holiday.name.${h.key}`)}</strong>
              <span>
                {weekdayLong(from, locale)} · {range}
              </span>
              {h.eve && (
                <span className="ph-eve">
                  {t("widgets.holiday.eve", { date: dayShort(dayOf(h.eve), locale) })}
                </span>
              )}
            </li>
          )
        })}
      </ul>
    </div>
  )
}

/**
 * Izgarada tatil bandı: tatil günü mesai boyu (08:00–17:30), arifede öğleden sonra (13:00–17:30).
 * Toplantıların arkasında kalır; basınca yılın tatil listesi açılır. `top`/`bottom`: px.
 */
export function HolidayBand({ holiday, top, bottom, onOpen }) {
  const { t } = useLocale()
  const name = t(`widgets.holiday.name.${holiday.key}`)
  const label = t(holiday.eve ? "plan.holidays.eveBlock" : "plan.holidays.block", { name })
  return (
    <button
      type="button"
      className="pg-hol"
      style={{ top, height: bottom - top }}
      onClick={onOpen}
      aria-label={`${label} · ${t("plan.holidays.see")}`}
    >
      {name}
      <small>{t(holiday.eve ? "plan.item.eve" : "plan.item.holiday")}</small>
    </button>
  )
}
