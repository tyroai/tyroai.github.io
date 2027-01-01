import { initialsOf } from "@/lib/personInitials"
import { personTone } from "@/lib/personTone"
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
    <span
      role="img"
      aria-label={label || undefined}
      style={personTone(label)}
      className={cn(
        "relative grid aspect-square w-full place-items-center overflow-hidden rounded-full text-[0.75rem] font-semibold",
        className,
      )}
    >
      {children ?? <span aria-hidden="true">{initialsOf(label)}</span>}
    </span>
  )
}
