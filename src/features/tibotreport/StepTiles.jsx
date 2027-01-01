import { HugeiconsIcon } from "@hugeicons/react"
import { STEP_ICONS } from "./look"
import { useReport } from "./ReportContext"

/** Yükü azaltacak adımlar, Kök Neden'dekiyle aynı sırada: ne, nerede, ayda kaç talep. Basınca gerekçesi. */
export function StepTiles({ advice }) {
  const { t, doc, words, goTo } = useReport()
  return (
    <ul className="trp-steps" style={{ "--trp-steps": advice.length }}>
      {advice.map((a) => (
        <li key={a.key}>
          <button type="button" className="trp-step" onClick={() => goTo("roots", a.key)}>
            <span className="trp-step-icon">
              <HugeiconsIcon icon={STEP_ICONS[a.key]} strokeWidth={1.8} aria-hidden="true" />
            </span>
            <span className="trp-step-title">{t(`tibotReport.advice.${a.key}.kind`)}</span>
            <span className="trp-step-where">{words.fullName(doc, a.pick)}</span>
            <span className="trp-step-number">
              <b>{t("tibotReport.perMonth", { n: words.num(a.perMonth) })}</b>
            </span>
          </button>
        </li>
      ))}
    </ul>
  )
}
