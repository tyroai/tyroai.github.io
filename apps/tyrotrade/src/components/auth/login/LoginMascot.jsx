import { lazy, Suspense } from "react"
import { LOGIN_PALETTE } from "@/providers/PaletteProvider"

const MascotOrb = lazy(() => import("@/components/brand/mascot/MascotOrb"))

const ORB_RATIO = 342 / 440

export function LoginMascot({ state, size }) {
  const width = Math.round(size / ORB_RATIO)
  const height = Math.round((width * 470) / 440)
  return (
    <div className="login-mascot" style={{ width, height }} aria-hidden="true">
      <Suspense fallback={null}>
        <MascotOrb
          decorative
          state={state}
          paletteId={LOGIN_PALETTE}
          followPointer="page"
          size={size}
        />
      </Suspense>
    </div>
  )
}
