import { useLocale } from "@/hooks/useLocale"
import { PlanSummary } from "./PlanSummary"
import { dayLong, loadText, weekdayShort } from "./lib/planText"

// Grafiğin tavanı en az yarım gün: tek toplantılı hafta dolu görünmesin.
const FLOOR_MINUTES = 240

/** Günlere göre yük: her gün bir sütun; basınca o gün seçilir. */
function LoadChart({ data, onPick }) {
  const { t, locale } = useLocale()
  const cells = data.week.cells
  const top = Math.max(FLOOR_MINUTES, ...cells.map((c) => c.load.minutes))
  const dense = cells.length > 7
  return (
    <div
      className="ps-chart"
      role="group"
      aria-label={t("plan.stats.load")}
      data-dense={dense ? "" : undefined}
    >
      {cells.map((c) => {
        const day = dayLong(c.date, locale)
        const label = c.load.off
          ? t("plan.stats.dayOff", { day })
          : c.load.minutes
            ? t("plan.stats.dayLoad", { day, load: loadText(t, c.load.minutes) })
            : t("plan.stats.dayFree", { day })
        return (
          <button
            key={c.key}
            type="button"
            className="ps-col"
            title={label}
            aria-pressed={c.on}
            data-today={c.today ? "" : undefined}
            data-off={c.load.off ? "" : undefined}
            onClick={() => onPick(c.key)}
          >
            <span className="ps-track">
              <span
                className="ps-bar"
                style={{ height: `${data.loading ? 0 : (c.load.minutes / top) * 100}%` }}
              />
            </span>
            <span className="ps-day">
              {dense ? c.date.getDate() : weekdayShort(c.date, locale)}
            </span>
            {/* Ad görünen kısaltmayla başlar (sesli komut onu söyler), ayrıntı ardından okunur. */}
            <span className="sr-only">{label}</span>
          </button>
        )
      })}
    </div>
  )
}

/**
 * Hafta (ya da ay) özeti: günlere göre yük grafiği ve altında Takvim özetinin satırları
 * (`PlanSummary`).
 */
export function PlanStats({ data, scope, slot, act, go }) {
  const { t } = useLocale()
  return (
    <section className="pp-sec">
      <h3 className="pp-h">
        {t(scope === "month" ? "plan.stats.titleMonth" : "plan.stats.title")}
      </h3>
      {/* Tek kart: üstte günlere göre yük, altında dönemin karoları. */}
      <div className="ps-card">
        <LoadChart data={data} onPick={go.day} />
        <PlanSummary data={data} slot={slot} act={act} go={go} />
      </div>
    </section>
  )
}
