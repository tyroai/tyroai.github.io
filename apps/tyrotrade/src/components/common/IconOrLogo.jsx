import { useEffect, useState } from "react"
import { HugeiconsIcon } from "@hugeicons/react"
import { getIconByName, loadFullIconSet } from "@/lib/iconRegistry"
import { cn } from "@/lib/utils"

export function IconOrLogo({ iconName, logo, className, size, strokeWidth = 1.6, alt = "" }) {
  const icon = useCatalogueIcon(iconName)
  if (logo) {
    return (
      <img
        src={logo}
        alt={alt}
        className="size-full object-cover"
        draggable={false}
      />
    )
  }
  if (!icon) {
    return (
      <span
        className={cn(
          "inline-flex items-center justify-center text-[0.625rem] font-semibold opacity-60",
          className,
        )}
      >
        ?
      </span>
    )
  }
  return (
    <HugeiconsIcon
      icon={icon}
      className={className}
      size={size}
      strokeWidth={strokeWidth}
    />
  )
}

function useCatalogueIcon(iconName) {
  const [, bump] = useState(0)
  const icon = getIconByName(iconName)
  useEffect(() => {
    if (!iconName || icon) return
    let alive = true
    loadFullIconSet().then(() => {
      if (alive) bump((n) => n + 1)
    })
    return () => {
      alive = false
    }
  }, [iconName, icon])
  return icon
}
