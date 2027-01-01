import { PastelOrb } from "@/components/brand/PastelOrb"
import { cn } from "@/lib/utils"

export function UserAvatar({ photoUrl, label, className, children }) {
  if (photoUrl) {
    return (
      <img
        src={photoUrl}
        alt={label || ""}
        className={cn(
          "relative aspect-square w-full overflow-hidden rounded-full object-cover",
          className,
        )}
      />
    )
  }
  return (
    <PastelOrb label={label} className={className}>
      {children}
    </PastelOrb>
  )
}
