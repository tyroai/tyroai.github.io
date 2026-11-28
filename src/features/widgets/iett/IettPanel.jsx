import { lazy, Suspense, useState } from "react"
import { HugeiconsIcon } from "@hugeicons/react"
import Alert02Icon from "@hugeicons/core-free-icons/Alert02Icon"
import Bus01Icon from "@hugeicons/core-free-icons/Bus01Icon"
import { useLocale } from "@/hooks/useLocale"
import { getDateTimeFormat } from "@/lib/intl-cache"
import { routeTitle, splitStopName, stopTitle } from "@/lib/iett/iettLive"
import { useIettView } from "./useIettView"

const IettMap = lazy(() => import("./IettMap"))
const TIME = { hour: "2-digit", minute: "2-digit" }

/**
 * İETT'nin ana görünümü (onaylanan taslak): durak sekmeleri, mini harita (yalnız `map`: başlık ve
 * Denetim Merkezi penceresi), büyük geri sayım, durak şeridi, sıradaki seferler, duyuru şeridi ve
 * alt satır. Hiçbir şey istek atmaz; veri depodan (`useIett`), yenileme kartın düğmesinde.
 */
export function IettPanel({
  s,
  now,
  map = false,
  density = null,
  active,
  onActive,
  toolbar,
  onEdit,
}) {
  const { t, locale } = useLocale()
  const fmt = getDateTimeFormat(locale, TIME)
  const stop = s.stops.find((x) => x.code === active) ?? s.stops[0]
  const v = useIettView(s, stop, now)
  const [mapFailed, setMapFailed] = useState(false)
  if (!stop || !v) return null
  const line = v.first?.line ?? stop.line
  const towards = stop.towards || splitStopName(stop.name).towards
  const lastAt = v.result?.at

  return (
    <div className="ie-panel" data-map={map ? "" : undefined} data-density={density ?? undefined}>
      <div className="ie-top">
        <div role="tablist" aria-label={t("tools.iett.stopTabs")} className="ie-tabs">
          {s.stops.map((x) => (
            <button
              key={x.code}
              type="button"
              role="tab"
              aria-selected={x.code === stop.code}
              className="ie-tab"
              onClick={() => onActive(x.code)}
            >
              <span>{stopTitle(x)}</span>
              {x.line && <i>{x.line}</i>}
            </button>
          ))}
        </div>
        {toolbar}
      </div>

      {map && v.coords && !mapFailed && (
        <Suspense fallback={<div className="iett-map ie-map ms-skeleton" />}>
          <IettMap
            className="ie-map"
            stop={v.coords}
            label={splitStopName(stop.name).name}
            bus={v.bus}
            route={v.route}
            path={v.bus?.path}
            onFail={() => setMapFailed(true)}
          >
            {v.bus?.age != null && (
              <span className="ie-live" aria-hidden="true">
                <i />
                {v.bus.age < 60
                  ? t("tools.iett.liveSec", { n: v.bus.age })
                  : t("tools.iett.liveMin", { n: Math.round(v.bus.age / 60) })}
              </span>
            )}
          </IettMap>
        </Suspense>
      )}

      {v.first?.left ? (
        <div className="ie-hero">
          <span className="ie-badge">{line}</span>
          <span className="ie-big" aria-hidden="true">
            {v.first.left}
            <small>{t("tools.iett.minutes", { n: "" }).trim()}</small>
          </span>
          <span className="ie-side">
            <b>≈ {fmt.format(v.first.eta)}</b>
            {towards && <span>{t("tools.iett.towards", { place: towards })}</span>}
          </span>
          <span className="sr-only">
            {t("tools.iett.etaSr", { line, time: fmt.format(v.first.eta), n: v.first.left })}
          </span>
        </div>
      ) : (
        <div className="ie-empty">
          <h4>
            {line
              ? t("tools.iett.noBusLine", { line })
              : t(v.result ? "tools.iett.noBus" : "tools.iett.never")}
          </h4>
          {v.schedule && (
            <p>
              {v.schedule.next
                ? t("tools.iett.nextDeparture", { time: v.schedule.next })
                : t("tools.iett.tomorrowFirst", {
                    last: v.schedule.last,
                    first: v.schedule.tomorrow ?? v.schedule.first,
                  })}
            </p>
          )}
        </div>
      )}

      {v.bus && (
        <p className="ie-where">
          <HugeiconsIcon icon={Bus01Icon} strokeWidth={1.9} aria-hidden="true" />
          {v.bus.stopsAway === 0
            ? t("tools.iett.atStop")
            : t("tools.iett.stopsAway", {
                n: v.bus.stopsAway,
                place: splitStopName(v.bus.nearName).name,
              })}
        </p>
      )}

      {v.strip && v.first?.left != null && (
        <ol className="ie-strip" aria-hidden="true">
          {v.strip.items.map((x, i) => (
            <li
              key={i}
              data-me={x.me ? "" : undefined}
              data-passed={v.strip.bus != null && i < v.strip.bus ? "" : undefined}
            >
              <i>{v.strip.bus === i && <HugeiconsIcon icon={Bus01Icon} strokeWidth={2} />}</i>
              <span>{splitStopName(x.name).name}</span>
            </li>
          ))}
        </ol>
      )}

      {map && v.later.length > 0 && (
        <>
          <p className="ie-sec">{t("tools.iett.later")}</p>
          <ul className="ie-later">
            {v.later.map((a, i) => (
              <li key={i}>
                <span className="ie-ln">{a.line}</span>
                <span className="ie-rt">{routeTitle(a.route)}</span>
                {a.eta && <b>{fmt.format(a.eta)}</b>}
                <em>{a.left ? t("tools.iett.minutes", { n: a.left }) : ""}</em>
              </li>
            ))}
          </ul>
        </>
      )}

      {v.notice && (
        <p className="ie-notice">
          <HugeiconsIcon icon={Alert02Icon} strokeWidth={2} aria-hidden="true" />
          <span>
            <b>{v.notice.line}</b> · {v.notice.text}
          </span>
        </p>
      )}

      <footer className="ie-foot">
        <span role="status">
          {v.error
            ? t("tools.iett.errorOther")
            : lastAt
              ? t("tools.iett.checkedAt", { time: fmt.format(lastAt) })
              : t("tools.iett.never")}{" "}
          · İETT
        </span>
        <button type="button" className="ie-link" onClick={() => onEdit(stop)}>
          {t("tools.iett.edit")}
        </button>
      </footer>
    </div>
  )
}
