import { useLocale } from "@/hooks/useLocale"
import { CelebrationIcon } from "./CelebrationIcon"
import { celebrationText } from "./lib/celebrationText"
import { isWeekend, weekSpan } from "./lib/planWeekend"
import { loadText, weekdayShort } from "./lib/planText"
import "./planMonth.css"

const LINES = 2

/**
 * Ay görünümü: hafta içi beş sütun; ayın bir hafta sonu gününde kayıt varsa yedi sütun (Pzt–Paz,
 * `lib/planWeekend`). Her gün bir karo (tarih, yük, ilk kayıtlar). Güne basınca o günün Gün
 * görünümü açılır; karo sürüklenen görevin bırakma hedefidir.
 */
export function PlanMonth({ data, onPick }) {
  const { t, locale } = useLocale()
  const cells = data.week.cells
  const seven = cells.some((c) => isWeekend(c.date))
  // Ayın ilk günü Pazartesi değilse baştaki boş karolar (Pzt = 0).
  const first = cells.length ? (cells[0].date.getDay() + 6) % 7 : 0
  const lead = seven ? first : Math.min(first, 4)
  const names = cells.length ? weekSpan(cells[0].date).slice(0, seven ? 7 : 5) : []
  return (
    <div
      className="pm"
      role="group"
      aria-label={t("plan.month.aria")}
      aria-busy={data.loading}
      style={{ "--pm-cols": seven ? 7 : 5 }}
    >
      <div className="pm-head" aria-hidden="true">
        {names.map((d) => (
          <span key={d.getTime()}>{weekdayShort(d, locale)}</span>
        ))}
      </div>
      <div className="pm-body">
        {Array.from({ length: lead }, (_, i) => (
          <div key={`b${i}`} className="pm-cell" data-blank="" aria-hidden="true" />
        ))}
        {cells.map((c) => {
          const rows = data.allSections.find((s) => s.key === c.key)?.rows ?? []
          const shown = rows.filter((r) => r.kind !== "suggest")
          const label = c.load.off
            ? t("plan.day.off")
            : c.load.minutes
              ? loadText(t, c.load.minutes)
              : ""
          return (
            <button
              key={c.key}
              type="button"
              className="pm-cell"
              data-plan-drop={c.key}
              data-today={c.today ? "" : undefined}
              data-past={c.past ? "" : undefined}
              data-off={c.load.off ? "" : undefined}
              onClick={() => onPick(c.key)}
            >
              <span className="pm-top">
                <span className="pm-num">{c.date.getDate()}</span>
                <span className="pm-load">{data.loading ? "" : label}</span>
              </span>
              {!data.loading &&
                shown.slice(0, LINES).map((r) => (
                  <span
                    key={r.id}
                    className="pm-line"
                    data-kind={r.holiday ? "holiday" : r.kind === "myLeave" ? "leave" : r.kind}
                    data-pending={r.pending ? "" : undefined}
                    data-private=""
                  >
                    {r.kind === "celebration" && (
                      <CelebrationIcon row={r} className="pg-chip-ico" />
                    )}
                    {r.holiday
                      ? t(`widgets.holiday.name.${r.holiday.key}`)
                      : r.kind === "celebration"
                        ? celebrationText(r, t).title
                        : r.title || "—"}
                  </span>
                ))}
              {!data.loading && shown.length > LINES && (
                <span className="pm-more">{t("plan.grid.more", { n: shown.length - LINES })}</span>
              )}
            </button>
          )
        })}
      </div>
    </div>
  )
}
