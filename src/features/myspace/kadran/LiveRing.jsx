import { durText } from "./lib/kadranText"
import "./liveRing.css"

const R = 16
const C = 2 * Math.PI * R

/**
 * Süren işin kalan süresi (alt çubukta simge kutusunun yerinde): türün renginde halka, kalan oranda dolu,
 * ortada kalan dakika. Zaman geçtikçe boşalır ve rengi solar (odak zamanlayıcısının halkası gibi,
 * `widgets/focustimer/TimerRing`). Dakikada bir adım: sürekli animasyon değil.
 */
export function LiveRing({ x, now, t }) {
  const span = Math.max(1, x.end - x.start)
  const leftMin = Math.max(0, Math.ceil(x.end - now))
  const left = Math.min(1, leftMin / span)
  const label = t("kadran.next.left", { dur: durText(t, leftMin) })
  // Ortada kısa: dakika; bir saati aşınca s:dd (her dilde okunur).
  const short =
    leftMin >= 60 ? `${Math.floor(leftMin / 60)}:${String(leftMin % 60).padStart(2, "0")}` : leftMin
  return (
    <span
      className="kd-live"
      data-kind={x.invite ? "invite" : x.kind}
      role="img"
      aria-label={label}
      title={label}
      style={{ "--left": left }}
    >
      <svg viewBox="0 0 36 36" aria-hidden="true">
        <circle className="kd-live-trk" cx="18" cy="18" r={R} />
        <circle
          className="kd-live-on"
          cx="18"
          cy="18"
          r={R}
          strokeDasharray={C}
          strokeDashoffset={C * (1 - left)}
        />
      </svg>
      <span className="kd-live-n num" aria-hidden="true">
        {short}
      </span>
    </span>
  )
}
