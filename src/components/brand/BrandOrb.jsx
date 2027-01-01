import { lazy, Suspense } from "react"
import { PastelVoiceOrb } from "@/components/brand/PastelVoiceOrb"
import { useMascotSettings, useOrbStyle } from "@/hooks/useOrbStyle"
import { useOrbIdleState } from "@/hooks/useOrbIdleState"
import { usePalette } from "@/hooks/usePalette"
import { LOGIN_PALETTE } from "@/providers/PaletteProvider"
import { cn } from "@/lib/utils"

const MascotOrb = lazy(() => import("@/components/brand/mascot/MascotOrb"))

const IDLE_STATE = {
  login: "orbiting",
  dashboard: "orbiting",
  chat: "speaking",
}

const LIVE_SURFACES = new Set(["chat", "dashboard"])

const LIVE_STATE = {
  listening: "listening",
  thinking: "thinking",
  speaking: "speaking",
}

export const ORB_RATIO = 342 / 440

export function BrandOrb({
  surface = "chat",
  state = "idle",
  expressive = false,
  mascotState: mascotStateProp,
  connecting = false,
  level = 0,
  size = 220,
  onClick,
  className,
  showIcon = false,
  reading = false,
  glasses = false,
  still = false,
  trackPage = false,
  restState,
  ariaLabel,
}) {
  const style = useOrbStyle()
  const settings = useMascotSettings()
  const { palette } = usePalette()
  const idleState = useOrbIdleState({
    enabled: style === "mascot" && surface === "dashboard",
    speed: settings.speed,
  })

  if (style !== "mascot") {
    return (
      <PastelVoiceOrb
        state={state}
        level={level}
        size={size}
        onClick={onClick}
        className={className}
        showIcon={showIcon}
        ariaLabel={ariaLabel}
      />
    )
  }

  const paletteId = surface === "login" ? LOGIN_PALETTE : palette
  const mascotState =
    mascotStateProp ??
    idleState ??
    restState ??
    (LIVE_SURFACES.has(surface)
      ? (LIVE_STATE[state] ?? IDLE_STATE[surface] ?? "idle")
      : connecting
        ? "success"
        : (IDLE_STATE[surface] ?? "idle"))
  const boxWidth = Math.round(size / ORB_RATIO)

  const mascot = (
    <Suspense
      fallback={
        <span
          aria-hidden="true"
          className="block"
          style={{ width: boxWidth, height: Math.round((boxWidth * 470) / 440) }}
        />
      }
    >
      <MascotOrb
        decorative
        state={mascotState}
        expression={idleState || expressive ? undefined : settings.expression}
        paletteId={paletteId}
        mesh={settings.mesh}
        meshIntensity={settings.meshIntensity}
        meshSpread={settings.meshSpread}
        glow={settings.glow}
        gloss={settings.gloss}
        speed={settings.speed}
        blink={settings.blink}
        followPointer={
          reading || still ? false : settings.follow ? (trackPage ? "page" : true) : false
        }
        reading={reading && !still}
        motion={!still}
        glasses={glasses}
        size={size}
      />
    </Suspense>
  )

  if (!onClick) {
    return <div className={cn("grid place-items-center", className)}>{mascot}</div>
  }

  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={ariaLabel ?? "TYRO"}
      className={cn(
        "relative grid place-items-center rounded-full border-0 bg-transparent p-0 outline-none",
        "appearance-none focus-visible:ring-2 focus-visible:ring-brand-via/40",
        className,
      )}
      style={{
        WebkitAppearance: "none",
        WebkitTapHighlightColor: "transparent",
        background: "transparent",
      }}
    >
      {mascot}
    </button>
  )
}
