import "@/lib/i18n/bell"
import { useId } from "react"
import { useNavigate } from "react-router-dom"
import { HugeiconsIcon } from "@hugeicons/react"
import Cancel01Icon from "@hugeicons/core-free-icons/Cancel01Icon"
import QuillWrite02Icon from "@hugeicons/core-free-icons/QuillWrite02Icon"
import { useLocale } from "@/hooks/useLocale"
import { getDateTimeFormat } from "@/lib/intl-cache"
import { markLeaveFormSent } from "@/lib/leaveForms"
import "./bellOof.css"

const DAY = { day: "numeric", month: "short" }

/**
 * ÇANIN İKİNCİ BEKLEYEN SORUSU: izne iki gün kala imzalı formu gönderilmemiş izin (`lib/leaveForms`)
 * — "3–5 Ara izninin formu imza bekliyor". *İmzala* Self Servis'te o izni açar (İmzala & Mail),
 * × "Verdim, sorma" formu gönderilmiş sayar (kâğıtla verilmişse). Otomatik yanıt satırının görünüşü.
 */
export function BellLeaveForm({ form, onClose }) {
  const { t, locale } = useLocale()
  const navigate = useNavigate()
  const id = useId()
  const day = getDateTimeFormat(locale, DAY)
  const range =
    form.start.toDateString() === form.end.toDateString()
      ? day.format(form.start)
      : `${day.format(form.start)} – ${day.format(form.end)}`
  return (
    <div className="bell-oof-slot">
      <div className="bell-oof">
        <span className="bell-oof-ic" aria-hidden="true">
          <HugeiconsIcon icon={QuillWrite02Icon} strokeWidth={1.8} />
        </span>
        <span className="bell-oof-text" id={id}>
          <span className="bell-oof-title" data-private="">
            {t("bell.leaveForm.title", { range })}
          </span>
          <span className="bell-oof-sub">{t("bell.leaveForm.sub")}</span>
        </span>
        <span className="bell-oof-actions">
          <button
            type="button"
            className="bell-oof-pill"
            aria-describedby={id}
            onClick={() => {
              onClose?.()
              navigate(`/self-service?tab=leave&ref=${encodeURIComponent(form.id)}`)
            }}
          >
            {t("bell.leaveForm.sign")}
          </button>
          <button
            type="button"
            className="bell-oof-x"
            aria-label={t("bell.leaveForm.handed")}
            title={t("bell.leaveForm.handed")}
            onClick={() => markLeaveFormSent(form.id)}
          >
            <HugeiconsIcon icon={Cancel01Icon} strokeWidth={2} aria-hidden="true" />
          </button>
        </span>
      </div>
    </div>
  )
}
