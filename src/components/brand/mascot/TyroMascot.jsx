import { memo, useEffect, useId, useLayoutEffect, useMemo, useRef } from "react"
import { renderMascot } from "./mascot.mjs"
import { MascotMesh } from "./MascotMesh"


const ORB_RATIO = 342 / 440

const PAGE_LOOK = { x: 26, y: 20, reach: 260 }
const FACE_Y = 243 / 470

function TyroMascotImpl({
  expression,
  state = "idle",
  palette = "ocean-breeze-v2",
  colors,
  mesh = false,
  size = 240,
  accent,
  glow = 0.55,
  gloss = 0.8,
  speed = 1,
  blink = true,
  motion = true,
  followPointer = true,
  reading = false,
  meshIntensity = 1,
  meshSpread = 1,
  className,
  style,
  decorative = false,
  glasses = false,
  costume = null,
}) {
  const id = `tyro-${useId().replace(/[^a-zA-Z0-9_-]/g, "")}`
  const container = useRef(null)

  const resetLook = () =>
    container.current?.querySelector("[data-look]")?.setAttribute("transform", "translate(0 0)")

  useEffect(() => {
    resetLook()
  }, [followPointer, motion, expression, state])

  function onPointerMove(event) {
    if (
      !followPointer ||
      followPointer === "page" ||
      reading ||
      !motion ||
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      return
    }
    const rect = event.currentTarget.getBoundingClientRect()
    const x = ((event.clientX - rect.left) / rect.width - 0.5) * 22
    const y = ((event.clientY - rect.top) / rect.height - 0.5) * 16
    container.current
      ?.querySelector("[data-look]")
      ?.setAttribute("transform", `translate(${x} ${y})`)
  }

  const costumeHat = costume?.hat ?? null
  const costumeOutfit = costume?.outfit ?? null
  const costumeYears = costume?.years ?? null
  const html = useMemo(
    () =>
      renderMascot({
        id,
        expression,
        state,
        palette,
        colors,
        mesh: false,
        accent,
        glow,
        gloss,
        speed,
        blink,
        motion,
        glasses,
        costume:
          costumeHat || costumeOutfit
            ? { hat: costumeHat, outfit: costumeOutfit, years: costumeYears }
            : null,
      }),
    [
      id,
      expression,
      state,
      palette,
      colors,
      accent,
      glow,
      gloss,
      speed,
      blink,
      motion,
      glasses,
      costumeHat,
      costumeOutfit,
      costumeYears,
    ],
  )

  const boxWidth = Math.round(size / ORB_RATIO)

  const pageFollow = followPointer === "page" && !reading && motion
  const lookRef = useRef({ x: 0, y: 0 })
  useEffect(() => {
    if (!pageFollow) return undefined
    const node = container.current
    const media = window.matchMedia("(prefers-reduced-motion: reduce)")
    let raf = 0
    let pending = null
    const apply = () => {
      raf = 0
      const look = node?.querySelector("[data-look]")
      if (!node || !look || !pending) return
      const rect = node.getBoundingClientRect()
      const dx = pending.x - (rect.left + rect.width / 2)
      const dy = pending.y - (rect.top + rect.height * FACE_Y)
      const dist = Math.hypot(dx, dy)
      const k = dist ? Math.min(1, dist / PAGE_LOOK.reach) / dist : 0
      const x = Math.round(dx * k * PAGE_LOOK.x * 10) / 10
      const y = Math.round(dy * k * PAGE_LOOK.y * 10) / 10
      lookRef.current = { x, y }
      look.style.transition = "transform .35s cubic-bezier(.2,.7,.2,1)"
      look.style.transform = `translate(${x}px, ${y}px)`
    }
    const onMove = (event) => {
      if (event.pointerType && event.pointerType !== "mouse" && event.pointerType !== "pen") return
      if (media.matches) return
      pending = { x: event.clientX, y: event.clientY }
      if (!raf) raf = requestAnimationFrame(apply)
    }
    window.addEventListener("pointermove", onMove, { passive: true })
    return () => {
      window.removeEventListener("pointermove", onMove)
      cancelAnimationFrame(raf)
      const look = node?.querySelector("[data-look]")
      if (look) {
        look.style.transform = ""
        look.style.transition = ""
      }
    }
  }, [pageFollow])
  useLayoutEffect(() => {
    if (!pageFollow) return
    const look = container.current?.querySelector("[data-look]")
    if (!look) return
    const { x, y } = lookRef.current
    look.style.transform = `translate(${x}px, ${y}px)`
  }, [html, pageFollow])

  const meshColors = colors ?? null

  return (
    <div
      ref={container}
      className={className}
      aria-hidden={decorative ? "true" : undefined}
      data-mascot-read={reading ? "" : undefined}
      style={{
        position: "relative",
        width: boxWidth,
        maxWidth: "100%",
        ...style,
      }}
      onPointerMove={onPointerMove}
      onPointerLeave={resetLook}
    >
      {mesh && meshColors ? (
        <MascotMesh
          colors={meshColors}
          intensity={meshIntensity}
          spread={meshSpread}
          style={{ position: "absolute", inset: 0, pointerEvents: "none" }}
        />
      ) : null}
      <div style={{ position: "relative" }} dangerouslySetInnerHTML={{ __html: html }} />
    </div>
  )
}

const TyroMascot = memo(TyroMascotImpl)
export default TyroMascot
