import { useEffect, useRef } from "react"
import { drawSpeaking, resolveDotRgb } from "./drawSpeaking"
import "./SpeakingVariants.css"

export function MiniOrb() {
  const canvasRef = useRef(null)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext("2d")
    if (!ctx) return

    const dpr = Math.min(window.devicePixelRatio || 1, 2)
    let side = 0
    const setupCanvas = () => {
      const next = Math.round(canvas.getBoundingClientRect().width)
      if (!next || next === side) return false
      side = next
      canvas.width = Math.round(side * dpr)
      canvas.height = Math.round(side * dpr)
      ctx.setTransform((dpr * side) / 292, 0, 0, (dpr * side) / 292, 0, 0)
      return true
    }
    setupCanvas()

    let rgb = resolveDotRgb(canvas, "color", 0, [0, 0, 0])
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)")
    let elapsed = 900
    let raf = 0
    let visible = true
    let previous = 0
    let lastDraw = -Infinity
    let running = false

    const paint = () => drawSpeaking(ctx, elapsed, rgb)
    paint()

    const loop = (now) => {
      if (!running) return
      elapsed += previous ? Math.min(now - previous, 50) : 0
      previous = now
      if (now - lastDraw >= 1000 / 30) {
        paint()
        lastDraw = now
      }
      raf = requestAnimationFrame(loop)
    }
    const sync = () => {
      const shouldRun = visible && !document.hidden && !motion.matches
      if (shouldRun && !running) {
        running = true
        previous = 0
        raf = requestAnimationFrame(loop)
      } else if (!shouldRun && running) {
        running = false
        cancelAnimationFrame(raf)
      }
    }

    const observer =
      typeof IntersectionObserver !== "undefined"
        ? new IntersectionObserver(([e]) => {
            visible = e.isIntersecting
            sync()
          })
        : null
    observer?.observe(canvas)
    const sizeWatcher =
      typeof ResizeObserver !== "undefined"
        ? new ResizeObserver(() => {
            if (setupCanvas()) paint()
          })
        : null
    sizeWatcher?.observe(canvas)
    const themeWatcher = new MutationObserver(() => {
      rgb = resolveDotRgb(canvas, "color", 0, [0, 0, 0])
      paint()
    })
    themeWatcher.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["data-palette", "class"],
    })
    motion.addEventListener("change", sync)
    document.addEventListener("visibilitychange", sync)
    sync()
    return () => {
      running = false
      cancelAnimationFrame(raf)
      observer?.disconnect()
      sizeWatcher?.disconnect()
      themeWatcher.disconnect()
      motion.removeEventListener("change", sync)
      document.removeEventListener("visibilitychange", sync)
    }
  }, [])

  return (
    <span className="wn-mini-orb" aria-hidden="true">
      <canvas ref={canvasRef} />
    </span>
  )
}
