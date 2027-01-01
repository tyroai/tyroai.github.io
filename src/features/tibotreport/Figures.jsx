import { HugeiconsIcon } from "@hugeicons/react"
import { FIGURE_ICONS } from "./look"
import { useReport } from "./ReportContext"

/** Altı sabit gösterge: simge, değer, kısa ad ve eski değer. İyi yeşil, dikkat turuncu, gerisi nötr. */
export function Figures({ figures }) {
  const { t, words, open } = useReport()
  const show = words.metric
  return (
    <ul className="trp-figures">
      {figures.map((f) => (
        <li key={f.key}>
          <button
            type="button"
            className="trp-figure"
            data-tone={f.tone}
            onClick={() => open({ kind: "metric", id: f.key })}
          >
            <span className="trp-figure-icon">
              <HugeiconsIcon icon={FIGURE_ICONS[f.key]} strokeWidth={1.8} aria-hidden="true" />
            </span>
            <span className="trp-figure-value">{show(f.key, f.now)}</span>
            <span className="trp-figure-name">{t(`tibotReport.metric.${f.key}`)}</span>
            {f.before != null && (
              <span className="trp-figure-before">
                {t("tibotReport.was", { v: show(f.key, f.before) })}
                {f.tone !== "calm" && (
                  <span className="sr-only">{t(`tibotReport.tone.${f.tone}`)}</span>
                )}
              </span>
            )}
          </button>
        </li>
      ))}
    </ul>
  )
}
