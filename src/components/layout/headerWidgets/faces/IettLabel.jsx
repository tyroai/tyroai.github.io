import { useMinuteNow } from "@/hooks/useMinuteNow"
import { HugeiconsIcon } from "@hugeicons/react"
import Bus01Icon from "@hugeicons/core-free-icons/Bus01Icon"
import { useLocale } from "@/hooks/useLocale"
import { getNumberFormat } from "@/lib/intl-cache"
import { isStale, minutesLeft, upcoming } from "@/lib/iett/iettView"
import { useIett } from "@/hooks/useIett"
import "./iettFace.css"

// "2 dk" / "2 min" / "2 мин": birim adı tarayıcının kendi yerelleştirmesinden (sözlük anahtarı yok);
// kısaltma noktası ("dk.", "мин.") dar yüzde atılır.
const MIN = { style: "unit", unit: "minute", unitDisplay: "short" }

/**
 * Başlık tepsisindeki yüz: ilk kayıtlı durakta sıradaki otobüse geri sayım ("8A 2 dk"). Son
 * bakıştaki tahmini varıştan, dakika saatiyle düşer — istek atmaz; otobüs geçince sıradaki gelir,
 * eski bakışta (10 dk) ya da bilgi yoksa yalnız simge kalır. Öğeye basınca pencere açılır, kart bir
 * kez yeniler.
 */
export function IettLabel() {
  const { locale } = useLocale()
  const s = useIett()
  const now = useMinuteNow()
  const stop = s.stops[0]
  const result = stop && s.results[stop.code]
  if (!stop || isStale(result, now)) return null
  const next = upcoming(stop, result, now, 3).find((a) => minutesLeft(a.eta, now) != null)
  const left = next && minutesLeft(next.eta, now)
  if (!left) return null
  return (
    <span className="text-[0.8125rem] font-semibold tabular-nums leading-none">
      {next.line} {getNumberFormat(locale, MIN).format(left).replace(/\.$/, "")}
    </span>
  )
}

/**
 * Tepsideki simge: paletin rampasında yuvarlak, içinde otobüs; son bakış tazeyse (10 dk) yeşil
 * canlı noktası. Yalnız eldeki veriden, istek atmaz.
 */
export function IettGlyph() {
  const s = useIett()
  const now = useMinuteNow()
  const stop = s.stops[0]
  const fresh = stop && !isStale(s.results[stop.code], now)
  return (
    <span className="iett-face" data-live={fresh ? "" : undefined} aria-hidden="true">
      <HugeiconsIcon icon={Bus01Icon} strokeWidth={2} />
    </span>
  )
}
