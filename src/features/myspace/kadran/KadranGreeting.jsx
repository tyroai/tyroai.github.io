import "@/lib/i18n/insight"
import { useMemo } from "react"
import { HugeiconsIcon } from "@hugeicons/react"
import Car01Icon from "@hugeicons/core-free-icons/Car01Icon"
import ClothesIcon from "@hugeicons/core-free-icons/ClothesIcon"
import FastWindIcon from "@hugeicons/core-free-icons/FastWindIcon"
import FlashIcon from "@hugeicons/core-free-icons/FlashIcon"
import GlassWaterIcon from "@hugeicons/core-free-icons/GlassWaterIcon"
import SnowflakeIcon from "@hugeicons/core-free-icons/SnowflakeIcon"
import SunriseIcon from "@hugeicons/core-free-icons/SunriseIcon"
import SunsetIcon from "@hugeicons/core-free-icons/SunsetIcon"
import UmbrellaIcon from "@hugeicons/core-free-icons/UmbrellaIcon"
import { useLocale } from "@/hooks/useLocale"
import { greetingKey } from "@/lib/greeting"
import { getDateTimeFormat } from "@/lib/intl-cache"
import { sunTimes } from "@/lib/sun"
import { openWeatherDetail } from "@/lib/weatherDetailBus"
import { cardSkyOf } from "@/lib/weatherSky"
import { weatherInsight } from "../lib/weatherInsight"
import { useGreetingHeading } from "../useGreetingHeading"
import { condKey } from "../weather/weatherFormat"
import { MiniSymbol } from "../weather/WeatherSymbols"
import { weatherTip } from "../welcome/welcomeText"
import { greetTip, nextSun } from "./lib/greetLine"
import "../weatherDialog.css"
import "../skyCard.css"

// Uyarının simgesi söylediği işten: şemsiyeni unutma → şemsiye, yola erken çık → araba…
const TIP_ICON = {
  rain: UmbrellaIcon,
  thunder: FlashIcon,
  snow: Car01Icon,
  fog: Car01Icon,
  wind: FastWindIcon,
  freeze: SnowflakeIcon,
  cold: ClothesIcon,
  heat: GlassWaterIcon,
}

const OPTS_DATE = { weekday: "long", day: "numeric", month: "long" }
const OPTS_TIME = { hour: "2-digit", minute: "2-digit" }

// Selamlamanın yer tutucuları: çeviri cümlesi kurulur, parçalar yerine React öğesi konur.
const HI = "\u27e6H\u27e7"
const NAME = "\u27e6N\u27e7"
// Türkçe ve İngilizcede selamlama başlık biçiminde ("İyi Geceler", "Good Evening"); öteki dillerde
// dilin kendi yazımı.
const TITLE = new Set(["tr", "en"])
const titled = (text, locale) =>
  TITLE.has(locale)
    ? text.replace(/(^|\s)(\p{L})/gu, (_, sp, ch) => sp + ch.toLocaleUpperCase(locale))
    : text

/**
 * Kadran düzeninin başı: selamlama ("İyi Geceler, Elif!" — ad paletin düz renginde) ve altında tek
 * satır — tarih · hava (simge, derece, durum, şehir) · varsa tek hava uyarısı ("şemsiyeni unutma") ·
 * sıradaki güneş olayı (simge ve saat: gündüz batış, akşam yarının doğuşu); hava kapalıysa ya da okunamadıysa
 * yalnız tarih. Şehir
 * ve hava düğmedir: uygulamanın hava ayrıntı penceresini açar (`lib/weatherDetailBus`). Günün
 * okuması burada yok: kadran kartının Özet'i söylüyor (bir bilgi bir kez).
 */
export function KadranGreeting({ env }) {
  const { t, locale } = useLocale()
  const now = new Date(env.now)
  const heading = useGreetingHeading(greetingKey(now.getHours()), env.celebration)
  const w = env.weather
  const ready = w?.status === "ready"
  const coords = ready ? w.forecast?.coords : null
  // Sıradaki güneş olayı: gündüz batış, battıktan sonra (ve sabah doğmadan) doğuş.
  const sun = nextSun(coords, now, sunTimes)
  const hourly = ready ? w.forecast?.hourly : null
  // Tek hava uyarısı (karşılama çekmecesinin kuralı): şemsiye, giyim, yol; süs yok.
  const tip = useMemo(
    () => (hourly ? greetTip(weatherTip(weatherInsight(hourly, env.now))) : null),
    [hourly, env.now],
  )
  const c = ready ? w.forecast?.current : null
  const date = getDateTimeFormat(locale, OPTS_DATE).format(now)
  const place = c ? w.place?.name || t("myspace.weather.here") : null
  const temp = c ? `${Math.round(c.temp)}°` : null
  const cond = c ? t(condKey(c.kind, c.night)).toLocaleLowerCase(locale) : null
  const sunTime = sun ? getDateTimeFormat(locale, OPTS_TIME).format(sun.at) : null
  const sunLine = sun
    ? t(sun.kind === "set" ? "kadran.sunset" : "kadran.tyro-foods", { time: sunTime })
    : null
  const hi = titled(heading, locale)
  const line = env.firstName ? t("kadran.hello", { greeting: HI, name: NAME }) : null
  return (
    <div className="kd-greet">
      <h2 className="kd-greet-t">
        {line
          ? line.split(/(\u27e6[HN]\u27e7)/).map((part, i) =>
              part === HI ? (
                <span key={i}>{hi}</span>
              ) : part === NAME ? (
                <span key={i} className="kd-greet-name">
                  {env.firstName}
                </span>
              ) : (
                part
              ),
            )
          : hi}
      </h2>
      <p className="kd-greet-s">
        <span className="kd-greet-date">{date}</span>
        {c && (
          <>
            {" · "}
            <button
              type="button"
              className="kd-greet-w"
              aria-haspopup="dialog"
              title={t("kadran.weatherOpen")}
              onClick={openWeatherDetail}
            >
              {/* Simge söylediği sözün önünde ("☁ 7° hafif yağmur"); hava kartlarının simgesi
                  (renkleri `.wxd-sky` göğünden), satırda durgun — boştaki sürekli hareket yok
                  (denetim B-16). Göz önce dereceye gider: koyu ve kalın. */}
              <span
                className="wxd-sky kd-greet-wx"
                data-weather={cardSkyOf(c.kind)}
                data-time={c.night ? "night" : "day"}
                aria-hidden="true"
              >
                <MiniSymbol kind={c.kind} night={c.night} size={16} />
              </span>
              <span className="kd-greet-temp">{temp}</span> {cond}
              {locale === "ar" ? "، " : ", "}
              {/* Uzun yer adı (mahalle, belediye) "…" ile kısalır; tamamı hava penceresinde. */}
              <span className="kd-greet-place">{place}</span>
            </button>
          </>
        )}
        {tip && (
          <>
            {" · "}
            <span className="kd-greet-tip">
              {TIP_ICON[tip] && (
                <HugeiconsIcon
                  icon={TIP_ICON[tip]}
                  size={14}
                  strokeWidth={1.9}
                  className="kd-greet-tip-ic"
                  aria-hidden="true"
                />
              )}
              {t(`insight.welcome.tip.${tip}`)}
            </span>
          </>
        )}
        {sunLine && (
          <>
            {" · "}
            {/* Görünen yalnız simge ve saat; ekran okuyucu tam cümleyi ("Gün batımı 17:35") okur. */}
            <span className="kd-greet-sun" title={sunLine}>
              <HugeiconsIcon
                icon={sun.kind === "set" ? SunsetIcon : SunriseIcon}
                size={14}
                strokeWidth={1.9}
                className="kd-greet-tip-ic"
                aria-hidden="true"
              />
              <span className="sr-only">{sunLine}</span>
              <span aria-hidden="true">{sunTime}</span>
            </span>
          </>
        )}
      </p>
    </div>
  )
}
