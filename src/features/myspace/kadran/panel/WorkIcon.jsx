import { useId } from "react"
import { HugeiconsIcon } from "@hugeicons/react"
import Tick02Icon from "@hugeicons/core-free-icons/Tick02Icon"
import { useLocale } from "@/hooks/useLocale"
import { hhmm, workState } from "../lib/dayModel"
import { durText } from "../lib/kadranText"
import "./workIcon.css"

const C = 2 * Math.PI * 8.5

/**
 * Mesai simgesi (panelin sekme satırının en sağı; prototipin "Mesai v3" simgesi): günün ne kadarının
 * geçtiğini gösteren küçük halka (halkanın renkleri); bitince camdan ✓ (kadrandaki ✓ ile aynı).
 * Üstüne gelince ya da odakta sağ üstten küçük kart açılır: mesai saatleri, yüzde, kalan süreyi
 * taşıyan çubuk. Kart CSS ile (gecikme yok, prototip): imleç simgeden karta geçebilir.
 */
export function WorkIcon({ model, now }) {
  const { t } = useLocale()
  const id = useId()
  const { pc, done, before, left } = workState(model, now)
  const range = `${hhmm(model.work.start)}–${hhmm(model.work.end)}`
  const label = done
    ? t("kadran.work.done")
    : before
      ? t("kadran.work.before", { dur: durText(t, model.work.start - now) })
      : t("kadran.work.left", { dur: durText(t, left) })
  const short = done || before ? "" : durText(t, left)
  // Kalan süre dolu kısma sığıyorsa içinde, sığmıyorsa hemen sağında.
  const inside = pc >= 42
  return (
    <div className="kd-wi-wrap">
      <button
        type="button"
        className="kd-wi kd-press"
        aria-label={t("kadran.work.aria", { state: label })}
        aria-describedby={`${id}t`}
      >
        {done ? (
          <span className="kd-wi-done" aria-hidden="true">
            <HugeiconsIcon icon={Tick02Icon} strokeWidth={2.4} />
          </span>
        ) : (
          <svg viewBox="0 0 24 24" aria-hidden="true" className="kd-wi-ring">
            <defs>
              <linearGradient id={`${id}g`} x1="0" y1="0" x2="1" y2="1">
                <stop offset="0" style={{ stopColor: "var(--kd-ring-1)" }} />
                <stop offset=".5" style={{ stopColor: "var(--kd-ring-2)" }} />
                <stop offset="1" style={{ stopColor: "var(--kd-ring-3)" }} />
              </linearGradient>
            </defs>
            <circle className="kd-wi-bg" cx="12" cy="12" r="8.5" />
            <circle
              cx="12"
              cy="12"
              r="8.5"
              fill="none"
              stroke={`url(#${id}g)`}
              strokeWidth="3"
              strokeLinecap="round"
              strokeDasharray={`${((pc / 100) * C).toFixed(1)} ${C.toFixed(1)}`}
              transform="rotate(-90 12 12)"
            />
            {!before && <circle className="kd-wi-dot" cx="12" cy="12" r="2.6" />}
          </svg>
        )}
      </button>
      <div id={`${id}t`} role="tooltip" className="kd-wi-pop">
        <div className="kd-wi-pop-in">
          <div className="kd-wi-h">
            <span>{t("kadran.work.title", { range })}</span>
            <span className="num">
              {done ? t("kadran.work.full") : t("kadran.work.pc", { n: Math.round(pc) })}
            </span>
          </div>
          <div className="kd-wi-track" data-done={done ? "" : undefined}>
            {!before && (
              <span className="kd-wi-fill" style={{ width: `${done ? 100 : Math.max(pc, 0)}%` }}>
                {short && inside && <span className="kd-wi-in num">{short}</span>}
              </span>
            )}
            {short && !inside && (
              <span className="kd-wi-out num" style={{ left: `max(calc(${pc}% + 8px), 54px)` }}>
                {short}
              </span>
            )}
            {!short && <span className="kd-wi-label">{label}</span>}
          </div>
        </div>
      </div>
    </div>
  )
}
