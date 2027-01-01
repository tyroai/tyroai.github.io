import { useEffect, useRef, useState } from "react"
import { HugeiconsIcon } from "@hugeicons/react"
import CheckListIcon from "@hugeicons/core-free-icons/CheckListIcon"
import HelpCircleIcon from "@hugeicons/core-free-icons/HelpCircleIcon"
import ViewIcon from "@hugeicons/core-free-icons/ViewIcon"
import { BrandOrb } from "@/components/brand/BrandOrb"
import { ActionButton } from "@/components/common/ActionButton"
import { InfoTip } from "@/components/common/InfoTip"
import { linesOf } from "../../lib/advice"
import { useReport } from "../../ReportContext"
import { useAdviceText } from "../../useAdviceText"

const PARTS = [
  ["see", ViewIcon],
  ["why", HelpCircleIcon],
  ["act", CheckListIcon],
]

/**
 * Yol gösteren: solda adımlar (en çok talebi etkileyen önce), sağda seçili adımın gerekçesi.
 * Küre gerçek küredir ama basılmaz; anlatanın TYRO olduğunu söyler.
 */
export function GuidePanel({ advice }) {
  const { t, words, open, step } = useReport()
  const { facts, titleOf, kindOf } = useAdviceText()
  const [chosen, setChosen] = useState(step)
  const talk = useRef(null)
  // Telefonda açıklama adımların altında: seçilince görünür olsun.
  useEffect(() => {
    if (chosen) talk.current?.scrollIntoView?.({ block: "nearest", behavior: "smooth" })
  }, [chosen])
  if (!advice.length) return <p className="trp-card trp-none">{t("tibotReport.advice.none")}</p>
  const now = advice.find((a) => a.key === chosen) ?? advice[0]
  const most = advice[0].perMonth
  const lines = linesOf(now)
  return (
    <div className="trp-stage trp-golden trp-guide" data-flip="">
      <div>
        <div className="trp-card-head">
          <h3 className="trp-card-title">{t("tibotReport.advice.title")}</h3>
          <InfoTip text={t("tibotReport.advice.tip")} />
        </div>
        <ol className="trp-guide-steps">
          {advice.map((a, i) => (
            <li key={a.key}>
              <button type="button" aria-pressed={a === now} onClick={() => setChosen(a.key)}>
                <span className="trp-guide-number">{words.num(i + 1)}</span>
                <span className="trp-row-main trp-row-two">
                  <span className="trp-row-sub">{kindOf(a)}</span>
                  <span className="trp-guide-name">{titleOf(a)}</span>
                  <span className="trp-guide-effect" aria-hidden="true">
                    <span style={{ width: `${(a.perMonth / most) * 100}%` }} />
                  </span>
                  <span className="trp-row-sub">
                    {t("tibotReport.advice.effect", { n: words.num(a.perMonth) })}
                  </span>
                </span>
              </button>
            </li>
          ))}
        </ol>
      </div>
      <div key={now.key} ref={talk} className="trp-guide-talk" aria-live="polite">
        <header>
          <span aria-hidden="true" inert className="trp-guide-orb">
            <BrandOrb surface="dashboard" state="idle" mascotState="idle" size={52} reading />
          </span>
          <h3>{titleOf(now)}</h3>
        </header>
        <dl>
          {PARTS.map(([part, icon]) => (
            <div key={part} data-part={part}>
              <dt>
                <HugeiconsIcon icon={icon} strokeWidth={1.8} aria-hidden="true" />
                {t(`tibotReport.advice.${part}`)}
              </dt>
              {lines[part].map((line) => (
                <dd key={line}>{t(`tibotReport.advice.${now.key}.${line}`, facts(now))}</dd>
              ))}
            </div>
          ))}
        </dl>
        <ActionButton tone="soft" onClick={() => open(now.pick)}>
          {t("tibotReport.advice.open")}
        </ActionButton>
      </div>
    </div>
  )
}
