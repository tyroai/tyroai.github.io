import { HugeiconsIcon } from "@hugeicons/react"
import { useLocale } from "@/hooks/useLocale"
import { outlookIcon, outlookShort, outlookText } from "./outlookText"
import "./outlook.css"

export function OutlookChip({ outlook, timeFmt, f, stroke }) {
  const { t } = useLocale()
  if (!outlook) return null
  return (
    <span className="sky-weather__outlook">
      <HugeiconsIcon icon={outlookIcon(outlook)} strokeWidth={stroke} aria-hidden="true" />
      <span aria-hidden="true" className="sky-weather__outlook-short">
        {outlookShort(outlook, { t, timeFmt, f })}
      </span>
      <span className="sky-weather__outlook-full">{outlookText(outlook, { t, timeFmt, f })}</span>
    </span>
  )
}
