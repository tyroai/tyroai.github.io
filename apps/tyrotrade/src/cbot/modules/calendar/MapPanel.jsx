import { HugeiconsIcon } from "@hugeicons/react"
import LinkSquare02Icon from "@hugeicons/core-free-icons/LinkSquare02Icon"
import { useLocale } from "@/hooks/useLocale"
import { countryName } from "./worldTable"

function OutLink({ href, children }) {
  const { t } = useLocale()
  return (
    <a className="cbot-cal-link" href={href} target="_blank" rel="noopener noreferrer">
      {children}
      <HugeiconsIcon icon={LinkSquare02Icon} size={13} strokeWidth={2} aria-hidden="true" />
      <span className="sr-only">{t("cbot.calendar.map.external")}</span>
    </a>
  )
}

export function MapPanel({ country, cropName, pageUrl }) {
  const { t } = useLocale()
  const page = pageUrl ? <OutLink href={pageUrl}>{t("cbot.calendar.map.page", { crop: cropName })}</OutLink> : null
  if (!country) {
    return (
      <div className="cbot-cal-map">
        <p className="t-head">{t("cbot.calendar.map.title")}</p>
        <p className="t-callout l2">{t("cbot.calendar.map.pick")}</p>
        {page}
      </div>
    )
  }
  const map = country.map
  const name = countryName(t, country.cc)
  return (
    <div className="cbot-cal-map">
      <p className="t-head">{t("cbot.calendar.map.name", { country: name, crop: cropName })}</p>
      {map ? (
        <>
          <p className="t-callout l2">
            {map.years ? t("cbot.calendar.map.years", { years: map.years }) : t("cbot.calendar.map.yearsUnknown")}
            {map.dataSource ? ` · ${t("cbot.calendar.map.dataSource", { source: map.dataSource })}` : ""}
          </p>
          <p className="t-callout l2">{t("cbot.calendar.map.published", { month: map.published })}</p>
          <p className="cbot-cal-links">
            <OutLink href={map.url}>{t("cbot.calendar.map.open")}</OutLink>
            {page}
          </p>
        </>
      ) : (
        <>
          <p className="t-callout l2">{t("cbot.calendar.map.none", { crop: cropName })}</p>
          {page}
        </>
      )}
    </div>
  )
}
