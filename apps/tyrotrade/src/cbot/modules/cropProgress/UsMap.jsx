import { useId, useMemo } from "react"
import { useTheme } from "@/hooks/useTheme"
import { labelInk, MISSING_FILL, MISSING_FILL_DARK, rampFill } from "./color"
import { stateRow } from "./cropData"
import { MapLegend } from "./MapLegend"
import geo from "./usStates.json"

/**
 * ABD eyalet haritası (Census 1:20m, EPSG:5070; yol sadeleştirilmiş). Dolgu sabit 0–100% rampı;
 * raporda olmayan ya da değeri eksik eyalet gri. `data-png`: ExportPngButton bu SVG'yi logolu çizer.
 * Boyut ve yazı rengi kaptan (`ChartBox` + `cropProgress.css`) gelir. `caption`: gösterge başlığı.
 */
export function UsMap({ table, fmt, active, onActive, label, caption }) {
  const gradientId = `cp${useId().replace(/:/g, "")}`
  const rows = useMemo(() => new Map(table.states.map(stateRow).map((r) => [r.name, r])), [table])
  const activeState = geo.states.find((s) => s.name === active)
  const noData = fmt.t("cbot.cropProgress.map.noData")
  const missing = useTheme().theme === "dark" ? MISSING_FILL_DARK : MISSING_FILL
  const fillOf = (v) => rampFill(v, missing)

  return (
    <svg data-png viewBox={geo.viewBox} role="group" aria-label={label}>
      {geo.states.map((s) => {
        const row = rows.get(s.name)
        const shown = row ? fmt.pct(row.value) : noData
        return (
          <path
            key={s.id}
            d={s.d}
            fill={fillOf(row?.value)}
            stroke="var(--card)"
            strokeWidth={0.8}
            strokeLinejoin="round"
            tabIndex={row ? 0 : undefined}
            aria-label={`${s.name}: ${shown}`}
            onMouseEnter={row ? () => onActive(s.name) : undefined}
            onMouseLeave={row ? () => onActive(null) : undefined}
            onFocus={row ? () => onActive(s.name) : undefined}
            onBlur={row ? () => onActive(null) : undefined}
          >
            <title>{`${s.name}: ${shown}`}</title>
          </path>
        )
      })}
      {activeState ? (
        <path d={activeState.d} fill="none" stroke="var(--foreground)" strokeWidth={2} strokeLinejoin="round" pointerEvents="none" />
      ) : null}
      {geo.states.map((s) => {
        const row = rows.get(s.name)
        if (!row) return null
        return (
          <text key={s.id} x={s.x} y={s.y} textAnchor="middle" fill={labelInk(fillOf(row.value))} pointerEvents="none">
            <tspan x={s.x} dy="-0.15em" fontSize={10} fontWeight={600}>
              {s.id}
            </tspan>
            <tspan x={s.x} dy="1.2em" fontSize={12.5} fontWeight={700}>
              {fmt.pct(row.value)}
            </tspan>
          </text>
        )
      })}
      <MapLegend id={gradientId} x={40} y={566} fmt={fmt} noData={noData} missing={missing} caption={caption} />
    </svg>
  )
}
