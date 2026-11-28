import { useEffect, useRef } from "react"
import { HugeiconsIcon } from "@hugeicons/react"
import { useLocale } from "@/hooks/useLocale"
import "./confirmCard.css"

/**
 * Eylem çipinin onay kartı (vizyon prototipinin "Önce sor"u, varsayılan): iş yapan çip (takvime
 * odak, Teams'te tebrik) basınca hemen yapmaz; çiplerin yerinde ne olacağını tek cümleyle anlatır,
 * Vazgeç · Onayla. Açılınca odak Onayla'da; Escape vazgeçer, odak çipe döner (`onCancel`).
 */
export function ConfirmCard({ chip, onOk, onCancel }) {
  const { t } = useLocale()
  const ok = useRef(null)
  useEffect(() => {
    ok.current?.focus({ preventScroll: true })
  }, [])
  return (
    <div
      className="kd-pc"
      role="group"
      aria-labelledby={`${chip.id}-t`}
      onKeyDown={(e) => {
        if (e.key !== "Escape") return
        e.stopPropagation()
        onCancel()
      }}
    >
      <div className="kd-pc-h">
        <span className="kd-pc-ic" aria-hidden="true">
          <HugeiconsIcon icon={chip.icon} strokeWidth={1.9} />
        </span>
        <b id={`${chip.id}-t`}>{chip.confirm.title}</b>
      </div>
      <p data-private="">{chip.confirm.desc}</p>
      <div className="kd-pc-a">
        <button type="button" className="kd-soft kd-press" onClick={onCancel}>
          {t("kadran.confirm.no")}
        </button>
        <button ref={ok} type="button" className="kd-primary kd-press" onClick={onOk}>
          {chip.confirm.ok}
        </button>
      </div>
    </div>
  )
}
