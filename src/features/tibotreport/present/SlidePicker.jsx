import { HugeiconsIcon } from "@hugeicons/react"
import Tick02Icon from "@hugeicons/core-free-icons/Tick02Icon"
import { useReport } from "../ReportContext"
import { Slide } from "./Slide"

/** Bütün slaytlar küçük boyda: basınca gider, kutusu kalkan sunumda ve PDF'te yer almaz. */
export function SlidePicker({ all, shown, current, onToggle, onGo, model, scope }) {
  const { t } = useReport()
  return (
    <div className="trs-picker">
      <ul>
        {all.map((k) => {
          const on = shown.includes(k)
          const name = t(`tibotReport.present.${k}`)
          return (
            <li key={k} data-off={!on || undefined}>
              <div className="trs-thumb" data-current={k === current || undefined}>
                <div className="trs-frame" inert>
                  <Slide
                    name={k}
                    model={model}
                    scope={scope}
                    at={shown.indexOf(k)}
                    of={shown.length}
                  />
                </div>
                <button
                  type="button"
                  aria-label={name}
                  aria-current={k === current ? "step" : undefined}
                  disabled={!on}
                  onClick={() => onGo(k)}
                />
              </div>
              <button
                type="button"
                className="trp-option"
                aria-pressed={on}
                // Son slayt kapatılamaz: boş sunum olmaz.
                disabled={on && shown.length === 1}
                onClick={() => onToggle(k)}
              >
                <span className="trp-check" aria-hidden="true">
                  <HugeiconsIcon icon={Tick02Icon} strokeWidth={2.6} />
                </span>
                <span>{name}</span>
              </button>
            </li>
          )
        })}
      </ul>
    </div>
  )
}
