import { HugeiconsIcon } from "@hugeicons/react"
/** <Icon of={Search01Icon} />: çizgi simge (Hugeicons), her yerde aynı kalınlık. */
export const Icon = ({ of, size = 17, weight = 1.6, className = "", ...rest }) => (
  <HugeiconsIcon icon={of} size={size} strokeWidth={weight} className={`ty-i ${className}`} aria-hidden="true" {...rest} />
)
