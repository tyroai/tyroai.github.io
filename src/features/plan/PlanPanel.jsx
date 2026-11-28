import { useState } from "react"
import { useMsal } from "@azure/msal-react"
import { HugeiconsIcon } from "@hugeicons/react"
import ArrowUp02Icon from "@hugeicons/core-free-icons/ArrowUp02Icon"
import Cancel01Icon from "@hugeicons/core-free-icons/Cancel01Icon"
import { ActionButton } from "@/components/common/ActionButton"
import { BrandOrb } from "@/components/brand/BrandOrb"
import { useLocale } from "@/hooks/useLocale"
import { freeWindows } from "@/lib/focusWindow"
import { PlanAgenda } from "./PlanAgenda"
import { PlanSay } from "./PlanSay"
import { PlanStats } from "./PlanStats"
import "./planAgenda.css"
import "./planPanel.css"

function Ask({ act }) {
  const { t } = useLocale()
  const [text, setText] = useState("")
  const send = (e) => {
    e.preventDefault()
    act.ask(text)
    setText("")
  }
  return (
    <section className="pp-sec">
      <h3 className="pp-h">{t("plan.ask.title")}</h3>
      <div className="pp-chips">
        {["focus", "balance"].map((k) => (
          <ActionButton key={k} size="inline" onClick={() => act.ask(t(`plan.ask.${k}`))}>
            {t(`plan.ask.${k}`)}
          </ActionButton>
        ))}
      </div>
      <form className="pp-ask" onSubmit={send}>
        <input
          className="pp-ask-input"
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder={t("plan.ask.placeholder")}
          aria-label={t("plan.ask.title")}
          enterKeyHint="send"
        />
        <button
          type="submit"
          className="pp-ask-send"
          aria-label={t("plan.ask.send")}
          disabled={!text.trim()}
        >
          <HugeiconsIcon icon={ArrowUp02Icon} />
        </button>
      </form>
    </section>
  )
}

/** Panelin gövdesi: özet cümlesi, hafta özeti, öneriler, yer bekleyenler (sürüklenebilir), yazarak oluştur. */
export function PlanPanelBody({ data, day, now, act, drag, slot, scope, go, onOpen }) {
  const free = data.loading ? [] : freeWindows(data.events, day, data.isToday ? now : null)
  return (
    <div className="pp-body">
      <PlanSay
        data={data}
        free={free}
        now={now}
        scope={scope}
        slot={slot}
        act={act}
        go={go}
        onOpen={onOpen}
      />

      <PlanStats data={data} scope={scope} slot={slot} act={act} go={go} />

      <PlanAgenda data={data} act={act} go={go} slot={slot} drag={drag} onOpen={onOpen} />

      <Ask act={act} />
    </div>
  )
}

/** Günün saatine göre selam: sabah · gün · akşam. */
function greeting(now) {
  const h = now.getHours()
  return h < 12 ? "morning" : h < 18 ? "day" : "evening"
}

/**
 * Panelin başlığı: dinleyen küre, kişiye seslenen selam ("Günaydın, Ömer") ve altında küçük
 * kaş (TYRO · Planlama asistanın); sağda kapat.
 */
export function PlanPanelHead({ onClose, now = new Date() }) {
  const { t } = useLocale()
  const { accounts } = useMsal()
  const name =
    String(accounts[0]?.name ?? "")
      .trim()
      .split(/\s+/)[0] || ""
  return (
    <div className="pp-head">
      <span className="pp-orb" aria-hidden="true" inert>
        <BrandOrb surface="dashboard" state="idle" mascotState="idle" size={26} />
      </span>
      <span className="pp-head-text">
        <span className="pp-eyebrow">{t("plan.panel.eyebrow")}</span>
        <span className="pp-hello">
          {name ? t(`plan.panel.hi.${greeting(now)}`, { name }) : "TYRO"}
        </span>
      </span>
      {onClose && (
        <ActionButton tone="plain" iconOnly onClick={onClose} aria-label={t("plan.panel.close")}>
          <HugeiconsIcon icon={Cancel01Icon} />
        </ActionButton>
      )}
    </div>
  )
}
