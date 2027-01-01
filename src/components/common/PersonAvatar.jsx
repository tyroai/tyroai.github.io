import { useState } from "react"
import { HugeiconsIcon } from "@hugeicons/react"
import Cancel01Icon from "@hugeicons/core-free-icons/Cancel01Icon"
import Tick02Icon from "@hugeicons/core-free-icons/Tick02Icon"
import { initialsOf } from "@/lib/personInitials"
import { personTone } from "@/lib/personTone"
import { cn } from "@/lib/utils"


const RESPONSE_BADGE = {
  accepted: { className: "bg-emerald-600 text-white", icon: Tick02Icon },
  declined: { className: "bg-destructive text-white", icon: Cancel01Icon },
}
const TENTATIVE_BADGE = "bg-amber-400 text-amber-950"

const PRESENCE_TONE = {
  available: "bg-emerald-500",
  busy: "bg-destructive",
  away: "bg-amber-400",
  offline: "bg-muted-foreground",
}

export function PersonAvatar({ name, photo, response, presence, presenceLabel, className }) {
  const badge = RESPONSE_BADGE[response]
  const tentative = response === "tentativelyAccepted"
  const tone = PRESENCE_TONE[presence]
  const [broken, setBroken] = useState(null)
  return (
    <span
      className={cn("relative inline-block shrink-0", className)}
      title={presenceLabel ? `${name} · ${presenceLabel}` : name}
    >
      {photo && broken !== photo ? (
        <img
          src={photo}
          alt=""
          className="block size-full rounded-full object-cover"
          onError={() => setBroken(photo)}
        />
      ) : (
        <span
          aria-hidden="true"
          className="grid size-full place-items-center rounded-full text-[0.6875rem] font-semibold"
          style={personTone(name)}
        >
          {initialsOf(name)}
        </span>
      )}
      {
}
      {tone && (
        <span
          aria-hidden="true"
          className={cn(
            "absolute top-[14.6%] right-[14.6%] size-[max(0.625rem,17%)] translate-x-1/2 -translate-y-1/2 rounded-full ring-2 ring-popover",
            tone,
          )}
        />
      )}
      {(badge || tentative) && (
        <span
          aria-hidden="true"
          className={cn(
            "absolute -right-0.5 -bottom-0.5 grid size-3 place-items-center rounded-full ring-2 ring-popover",
            badge ? badge.className : TENTATIVE_BADGE,
          )}
        >
          {badge ? (
            <HugeiconsIcon icon={badge.icon} className="size-2" strokeWidth={3.5} />
          ) : (
            <span className="text-[0.4375rem] font-bold leading-none">?</span>
          )}
        </span>
      )}
    </span>
  )
}
