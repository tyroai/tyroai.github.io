import { HugeiconsIcon } from "@hugeicons/react"
import Cancel01Icon from "@hugeicons/core-free-icons/Cancel01Icon"
import Tick02Icon from "@hugeicons/core-free-icons/Tick02Icon"
import { cn } from "@/lib/utils"

/**
 * A person, as the Outlook-style panels draw one: their Graph photo when we
 * have it, a deterministic initials circle when we don't, and optionally an
 * RSVP badge pinned to the corner.
 *
 * The initials palette is fixed rather than brand-driven on purpose — the
 * same person must stay the same colour across palette switches, or the
 * avatar stops being an identity cue and becomes decoration.
 */

const PERSON_HUES = [230, 25, 145, 300, 340, 65, 190]

function initials(name) {
  return (name || "")
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? "")
    .join("")
}

function personTone(name) {
  let hash = 0
  for (let i = 0; i < name.length; i++) hash = (hash * 31 + name.charCodeAt(i)) | 0
  const hue = PERSON_HUES[Math.abs(hash) % PERSON_HUES.length]
  return {
    backgroundColor: `oklch(0.88 0.055 ${hue})`,
    color: `oklch(0.42 0.11 ${hue})`,
  }
}

// Each badge uses its token's PAIRED foreground, not white: white on the
// light theme's amber is ~1.6:1 and on the dark theme's green ~2:1 — the
// pairs exist in index.css precisely so this never has to be guessed.
const RESPONSE_BADGE = {
  accepted: {
    className: "bg-[var(--success)] text-[var(--success-foreground)]",
    icon: Tick02Icon,
  },
  declined: { className: "bg-destructive text-white", icon: Cancel01Icon },
}

/** Canlı Teams durumunun rengi. `--success/--warning/--destructive` üçü de
 *  paletlerde tanımlı ve temayla değişiyor. */
const PRESENCE_TONE = {
  available: "var(--success)",
  busy: "var(--destructive)",
  away: "var(--warning)",
  offline: "var(--muted-foreground)",
}

/** Photo if Graph has one, initials circle if not, response badge on top. */
export function PersonAvatar({ name, photo, response, presence, presenceLabel, className }) {
  const badge = RESPONSE_BADGE[response]
  const tentative = response === "tentativelyAccepted"
  const tone = PRESENCE_TONE[presence]
  return (
    <span
      className={cn("relative inline-block shrink-0", className)}
      title={presenceLabel ? `${name} · ${presenceLabel}` : name}
    >
      {photo ? (
        <img src={photo} alt="" className="size-full rounded-full object-cover" />
      ) : (
        <span
          className="grid size-full place-items-center rounded-full text-[0.5625rem] font-semibold"
          style={personTone(name)}
        >
          {initials(name)}
        </span>
      )}
      {/* Canlı durum ÜST sağda; RSVP rozeti alt sağda kalır. İkisi farklı
          soruların cevabı — "geliyor mu" ile "şu an masasında mı" — ve aynı
          köşeyi paylaşsalardı biri diğerini gizlerdi. Durum bilinmiyorsa
          hiç nokta çizilmez. */}
      {tone && (
        <span
          aria-hidden="true"
          className="absolute -top-0.5 -right-0.5 size-2.5 rounded-full ring-2 ring-popover"
          style={{ background: tone }}
        />
      )}
      {(badge || tentative) && (
        <span
          aria-hidden="true"
          className={cn(
            "absolute -right-0.5 -bottom-0.5 grid size-3 place-items-center rounded-full ring-2 ring-popover",
            badge ? badge.className : "bg-[var(--warning)] text-[var(--warning-foreground)]",
          )}
        >
          {badge ? (
            <HugeiconsIcon icon={badge.icon} className="size-2" strokeWidth={3.5} />
          ) : (
            <span className="text-[0.4375rem] font-bold leading-none text-[var(--warning-foreground)]">?</span>
          )}
        </span>
      )}
    </span>
  )
}
