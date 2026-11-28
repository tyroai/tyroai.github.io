import { HugeiconsIcon } from "@hugeicons/react"
import Cancel01Icon from "@hugeicons/core-free-icons/Cancel01Icon"
import SparklesIcon from "@hugeicons/core-free-icons/SparklesIcon"
import { hhmm } from "./lib/dayModel"
import { PillName, PillShell } from "./PillShell"
import { SkipFocus } from "./SkipFocus"

/** TYRO önerisinin eylemi: odak ekle (onay kartıyla), hazır soru ya da bağlantı. */
function runAct(act, actions) {
  if (!act) return null
  if (act.type === "addFocus") return actions.addFocus
  if (act.type === "ask") return () => actions.ask(act.prompt)
  if (act.type === "open") return () => window.open(act.href, "_blank", "noopener,noreferrer")
  return null
}

/**
 * Kadrandaki TYRO noktası (öneri, not) alt çubukta: saat, öneri ve tek eylemi. Üstüne gelinince
 * önizleme; dokununca seçili kalır (`pinned`: × Sıradaki'ye döner).
 */
export function TyroPill({ x, pinned, actions, onUnpick, t }) {
  const run = runAct(x.act, actions)
  // Odak önerisinin noktası: × "istemiyorum" (önce sorar); seçimi bırakmak için ikinci × olmaz.
  const focus = x.act?.type === "addFocus"
  return (
    <PillShell key={x.id} x={x} data-kind="tyro" data-picked={pinned ? "" : undefined}>
      <span className="kd-ibox" data-kind="tyro">
        <HugeiconsIcon icon={SparklesIcon} strokeWidth={1.8} aria-hidden="true" />
      </span>
      <PillName x={x}>
        <span className="kd-next-t">
          <span className="kd-next-k num">{t("kadran.next.tyroKicker", { time: hhmm(x.at) })}</span>
          <span className="kd-next-n" data-private="">
            {x.title}
          </span>
        </span>
      </PillName>
      {focus && <SkipFocus actions={actions} t={t} />}
      {pinned && !focus && (
        <button
          type="button"
          className="kd-x kd-press"
          aria-label={t("kadran.next.unpick")}
          title={t("kadran.next.unpick")}
          onClick={onUnpick}
        >
          <HugeiconsIcon icon={Cancel01Icon} strokeWidth={2} aria-hidden="true" />
        </button>
      )}
      {run && (
        <button type="button" className="kd-primary kd-press" onClick={run}>
          {t(x.actLabel ?? "kadran.act.open")}
        </button>
      )}
    </PillShell>
  )
}
