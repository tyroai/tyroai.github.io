import { Field } from "@/cbot/ui"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { useLocale } from "@/hooks/useLocale"
import { myLabel } from "./numeric"
import "./exportSales.css"

export function SeasonField({ seasons, value, onChange }) {
  const { t } = useLocale()
  const label = t("cbot.exportSales.season.label")
  return (
    <Field label={label}>
      <Select value={String(value)} onValueChange={(v) => v && onChange(Number(v))}>
        <SelectTrigger aria-label={label}>
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {seasons.map((my) => (
            <SelectItem key={my} value={String(my)}>
              {myLabel(my)}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </Field>
  )
}

export function SeasonLegend({ lines, hidden, onToggle }) {
  const { t } = useLocale()
  return (
    <div className="cbot-legend" role="group" aria-label={t("cbot.exportSales.season.toggle")}>
      {lines.map((l) =>
        l.fixed ? (
          <span key={l.key} className="cbot-legend-item">
            <span className="cbot-legend-key" data-kind={l.kind} style={{ "--k": l.token }} />
            {l.label}
          </span>
        ) : (
          <button
            key={l.key}
            type="button"
            className="cbot-legend-item cbot-season-toggle"
            aria-pressed={!hidden.has(l.key)}
            onClick={() => onToggle(l.key)}
          >
            <span className="cbot-legend-key" data-kind={l.kind} style={{ "--k": l.token }} />
            {l.label}
          </button>
        ),
      )}
    </div>
  )
}
