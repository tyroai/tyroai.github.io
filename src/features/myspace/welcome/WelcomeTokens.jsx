import { HugeiconsIcon } from "@hugeicons/react"
import { BrandOrb } from "@/components/brand/BrandOrb"
import CloudAngledRainIcon from "@hugeicons/core-free-icons/CloudAngledRainIcon"
import CloudAngledZapIcon from "@hugeicons/core-free-icons/CloudAngledZapIcon"
import CloudBigRainIcon from "@hugeicons/core-free-icons/CloudBigRainIcon"
import CloudFastWindIcon from "@hugeicons/core-free-icons/CloudFastWindIcon"
import CloudHailstoneIcon from "@hugeicons/core-free-icons/CloudHailstoneIcon"
import CloudIcon from "@hugeicons/core-free-icons/CloudIcon"
import CloudLittleRainIcon from "@hugeicons/core-free-icons/CloudLittleRainIcon"
import CloudMidRainIcon from "@hugeicons/core-free-icons/CloudMidRainIcon"
import CloudSnowIcon from "@hugeicons/core-free-icons/CloudSnowIcon"
import Moon02Icon from "@hugeicons/core-free-icons/Moon02Icon"
import MoonCloudIcon from "@hugeicons/core-free-icons/MoonCloudIcon"
import Sun01Icon from "@hugeicons/core-free-icons/Sun01Icon"
import SunCloud02Icon from "@hugeicons/core-free-icons/SunCloud02Icon"
import { splitMinor } from "./welcomeText"
import "./welcomeTokens.css"

const SKY = {
  clear: Sun01Icon,
  partly: SunCloud02Icon,
  cloudy: CloudIcon,
  fog: CloudFastWindIcon,
  lightRain: CloudLittleRainIcon,
  rain: CloudMidRainIcon,
  showers: CloudAngledRainIcon,
  heavyRain: CloudBigRainIcon,
  sleet: CloudHailstoneIcon,
  snow: CloudSnowIcon,
  thunder: CloudAngledZapIcon,
}
const NIGHT_SKY = { clear: Moon02Icon, partly: MoonCloudIcon }

export function Mark({ children }) {
  return <span className="welcome-mark">{children}</span>
}

export function Value({ text }) {
  const [major, minor] = splitMinor(text)
  return (
    <span className="welcome-mark">
      {major}
      {minor && (
        <span className="welcome-minor" data-deg={minor === "°" ? "" : undefined}>
          {minor}
        </span>
      )}
    </span>
  )
}

export function WeatherPearl({ kind, night }) {
  const icon = (night && NIGHT_SKY[kind]) || SKY[kind] || CloudIcon
  return (
    <span aria-hidden="true" className="welcome-pearl">
      <HugeiconsIcon icon={icon} strokeWidth={2} />
    </span>
  )
}

export function OrbToken() {
  return (
    <span aria-hidden="true" inert className="welcome-orbtok">
      <span className="welcome-orbtok-in">
        <BrandOrb surface="dashboard" state="idle" mascotState="idle" size={ORB_TOKEN_PX} reading />
      </span>
    </span>
  )
}
const ORB_TOKEN_PX = 42

export function Coins({ people }) {
  if (!people?.length) return null
  return (
    <span aria-hidden="true" className="welcome-coins">
      {people.map((p, i) => (
        <span key={p.key} className="welcome-coin" data-tone={(i % 4) + 1}>
          <span>{p.initials}</span>
        </span>
      ))}
    </span>
  )
}
