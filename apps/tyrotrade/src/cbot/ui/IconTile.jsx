import { HugeiconsIcon } from "@hugeicons/react"
import { domainStyle } from "@/cbot/domains"

/** Alan renginde yumuşak simge karosu. `domain` verilmezse üstteki alan rengini kullanır. */
export function IconTile({ icon, domain, size = "md" }) {
  const px = size === "lg" ? 22 : size === "sm" ? 14 : 18
  return (
    <span className="cbot-tile" data-size={size} style={domain ? domainStyle(domain) : undefined} aria-hidden="true">
      <HugeiconsIcon icon={icon} size={px} strokeWidth={1.75} />
    </span>
  )
}
