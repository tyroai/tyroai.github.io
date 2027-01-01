import { cn } from "@/lib/utils"
import { SkyCard } from "./weather/SkyCard"
import "./weatherDialog.css"
import "./skyCard.css"
import "./weather/skyCompact.css"
import "./weather/skyPlain.css"
import "./weather/skyInsight.css"


export function WeatherGreeting({ w, celebration = null, plain = false, className }) {
  if (w.status === "off") return null
  return (
    <div data-slot="weather-pill" className={cn("flex min-w-0 flex-col", className)}>
      <SkyCard w={w} headline={!plain} celebration={plain ? null : celebration} />
    </div>
  )
}
