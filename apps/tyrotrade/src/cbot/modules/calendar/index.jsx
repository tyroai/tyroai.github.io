import { useMemo, useState } from "react"
import { DataState } from "@/cbot/components/DataState"
import { useCbotData } from "@/cbot/data/useCbotData"
import { domainStyle } from "@/cbot/domains"
import { PRODUCT_LABEL_KEY } from "@/cbot/products"
import { useLocale } from "@/hooks/useLocale"
import { StatesCard } from "./StatesCard"
import { UpcomingCard } from "./UpcomingCard"
import { WorldCard } from "./WorldCard"
import { cropsFor } from "./model"
import { upcomingEvents } from "./upcoming"
import { countriesFor, pickCountries, productMeta } from "./world"
import "./calendar.css"

export { useCalendarHeadline } from "./useCalendarHeadline"

export function CalendarView({ product }) {
  const { t } = useLocale()
  const { status, data } = useCbotData("calendar")
  const [picked, setPicked] = useState({ product, country: "all" })
  const country = picked.product === product ? picked.country : "all"
  const setCountry = (cc) => setPicked({ product, country: cc })

  const countries = useMemo(() => countriesFor(data?.world, product), [data, product])
  const shown = useMemo(() => pickCountries(countries, country), [countries, country])
  const today = new Date()
  const events = useMemo(() => upcomingEvents(shown, new Date()), [shown])
  const crops = useMemo(() => cropsFor(data, product), [data, product])

  if (status !== "ready") return <DataState status={status} />

  const cropName = t(PRODUCT_LABEL_KEY[product])
  const source = data.world?.source ?? data.source
  return (
    <div className="cbot-cal" style={domainStyle("calendar")}>
      <WorldCard
        countries={countries}
        shown={shown}
        country={country}
        onCountry={setCountry}
        meta={productMeta(data.world, product)}
        source={source}
        cropName={cropName}
      />
      {countries.length > 0 ? (
        <UpcomingCard events={events} country={country} cropName={cropName} source={source} today={today} />
      ) : null}
      {crops.length > 0 ? <StatesCard data={data} crops={crops} /> : <DataState status="ready" empty />}
    </div>
  )
}
