import { NOTCH_TOP } from "@/lib/edgeNotchGeometry"

export function EdgeNotchFrame({ children }) {
  return (
    <div
      className="pointer-events-none fixed z-30 hidden w-[5.625rem] lg:block"
      style={{
        top: NOTCH_TOP,
        transform: "translateY(-50%)",
        right: "var(--notch-edge, 0px)",
        clipPath: "inset(-100vh 0 -100vh -100vw)",
      }}
    >
      {children}
    </div>
  )
}
