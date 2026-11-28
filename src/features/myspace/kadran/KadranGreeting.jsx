import "@/lib/i18n/insight"
import { useMemo } from "react"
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
 * satır — tarih · şehir ve hava (canlı simgeyle) · varsa tek hava uyarısı ("şemsiyeni unutma") ·
 * sıradaki güneş olayı (gündüz batış, akşam yarının doğuşu); hava kapalıysa ya da okunamadıysa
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
  const weather = c
    ? `${w.place?.name || t("myspace.weather.here")} ${Math.round(c.temp)}°, ${t(condKey(c.kind, c.night)).toLocaleLowerCase(locale)}`
    : null
  const sunLine = sun
    ? t(sun.kind === "set" ? "kadran.sunset" : "kadran.tyro-foods", {
        time: getDateTimeFormat(locale, OPTS_TIME).format(sun.at),
      })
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
        {weather && (
          <>
            {" · "}
            <button
              type="button"
              className="kd-greet-w"
              aria-haspopup="dialog"
              title={t("kadran.weatherOpen")}
              onClick={openWeatherDetail}
            >
              {weather}
              {/* Hava kartlarının canlı simgesi, durumun sonunda (renkleri `.wxd-sky` göğünden). */}
              <span
                className="wxd-sky kd-greet-wx"
                data-weather={cardSkyOf(c.kind)}
                data-time={c.night ? "night" : "day"}
                aria-hidden="true"
              >
                <MiniSymbol kind={c.kind} night={c.night} size={18} live />
              </span>
            </button>
          </>
        )}
        {tip && (
          <>
            {" · "}
            <span className="kd-greet-tip">{t(`insight.welcome.tip.${tip}`)}</span>
          </>
        )}
        {sunLine && ` · ${sunLine}`}
      </p>
    </div>
  )
}
