import { MiniSymbol } from "@/features/myspace/weather/WeatherSymbols"
import { cardSkyOf } from "@/lib/weatherSky"
import "@/features/myspace/weatherDialog.css"
import "@/features/myspace/skyCard.css"

export default function WeatherSymbol({ kind, night }) {
  return (
    <span
      className="wxd-sky tray-weather"
      data-weather={cardSkyOf(kind)}
      data-time={night ? "night" : "day"}
    >
      <MiniSymbol kind={kind} night={night} size={22} />
    </span>
  )
}
