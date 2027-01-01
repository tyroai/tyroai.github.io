import { useEffect, useId, useRef, useState } from "react"
import { HugeiconsIcon } from "@hugeicons/react"
import ArrowRight01Icon from "@hugeicons/core-free-icons/ArrowRight01Icon"
import ArrowShrink02Icon from "@hugeicons/core-free-icons/ArrowShrink02Icon"
import ArrowLeft01Icon from "@hugeicons/core-free-icons/ArrowLeft01Icon"
import { pick } from "../entryText"
import { drawSpeaking, resolveDotRgb } from "./drawSpeaking"
import "./SpeakingCard.css"
import "./SpeakingVariants.css"

const VOICE_DOT = { prop: "--brand-to", mix: 0.6, target: [255, 255, 255] }

export function SpeakingCore({
  t,
  locale,
  entries,
  entry,
  index,
  active,
  onSelect,
  onOpenAll,
  onGo,
  autoPlay = true,
  variant = "",
  orbMode = "lean",
  onMinimize,
  dot = VOICE_DOT,
}) {
  const rootRef = useRef(null)
  const canvasRef = useRef(null)
  const elapsedRef = useRef(900)
  const pullTargetRef = useRef({ x: 0, y: 0, k: 0 })
  const pullRef = useRef({ x: 0, y: 0, k: 0 })
  const [paused, setPaused] = useState(!autoPlay)
  const titleId = useId()
  const { prop: dotProp, mix: dotMix, target: dotTarget } = dot

  useEffect(() => {
    const canvas = canvasRef.current
    const root = rootRef.current
    if (!canvas || !root) return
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

    let rgb = resolveDotRgb(canvas, dotProp, dotMix, dotTarget)
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)")
    let raf = 0
    let visible = true
    let previous = 0
    let lastDraw = -Infinity
    let running = false

    const paint = () => drawSpeaking(ctx, elapsedRef.current, rgb, pullRef.current, orbMode)
    paint()

    const onPointerMove = (e) => {
      const box = canvas.getBoundingClientRect()
      const cx = box.left + box.width / 2
      const cy = box.top + box.height / 2
      const half = box.width / 2 || 1
      const clamp = (v) => Math.max(-1, Math.min(1, v))
      pullTargetRef.current = {
        x: clamp((e.clientX - cx) / half),
        y: clamp((cy - e.clientY) / half),
        k: 1,
      }
    }
    const onPointerLeave = () => {
      pullTargetRef.current = { ...pullTargetRef.current, x: 0, y: 0, k: 0 }
    }

    const loop = (now) => {
      if (!running) return
      elapsedRef.current += previous ? Math.min(now - previous, 50) : 0
      previous = now
      const target = pullTargetRef.current
      const seen = pullRef.current
      pullRef.current = {
        x: seen.x + (target.x - seen.x) * 0.12,
        y: seen.y + (target.y - seen.y) * 0.12,
        k: seen.k + (target.k - seen.k) * 0.12,
      }
      if (now - lastDraw >= 1000 / 30) {
        paint()
        lastDraw = now
      }
      raf = requestAnimationFrame(loop)
    }
    const sync = () => {
      const shouldRun = !paused && visible && !document.hidden && !motion.matches
      if (shouldRun && !running) {
        running = true
        previous = 0
        raf = requestAnimationFrame(loop)
      } else if (!shouldRun && running) {
        running = false
        cancelAnimationFrame(raf)
      }
    }
    const repaintColour = () => {
      rgb = resolveDotRgb(canvas, dotProp, dotMix, dotTarget)
      paint()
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
    const themeWatcher = new MutationObserver(repaintColour)
    themeWatcher.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["data-palette", "class"],
    })
    motion.addEventListener("change", sync)
    document.addEventListener("visibilitychange", sync)
    root.addEventListener("pointermove", onPointerMove)
    root.addEventListener("pointerleave", onPointerLeave)
    sync()
    return () => {
      running = false
      cancelAnimationFrame(raf)
      observer?.disconnect()
      sizeWatcher?.disconnect()
      themeWatcher.disconnect()
      motion.removeEventListener("change", sync)
      document.removeEventListener("visibilitychange", sync)
      root.removeEventListener("pointermove", onPointerMove)
      root.removeEventListener("pointerleave", onPointerLeave)
    }
  }, [paused, orbMode, dotProp, dotMix, dotTarget])

  return (
    <div className="wn-speaking-scope">
      <aside
        ref={rootRef}
        aria-labelledby={titleId}
        className={`wn-speaking ${variant ? `wn-speaking-${variant}` : ""} ${
          active ? "wn-speaking-active" : ""
        }`}
      >
        <div className="wn-top">
          {
}
          <button
            type="button"
            className="wn-label"
            lang={locale}
            style={{ textTransform: "uppercase" }}
            onClick={() => onGo(`/whats-new#${entry.id}`)}
            aria-label={`${t("whatsNew.title")}: ${pick(entry.title, locale)}`}
          >
            <span className="wn-dot" aria-hidden="true" />
            {t("whatsNew.title")}
          </button>
          {onMinimize ? (
            <button
              className="wn-pause"
              type="button"
              onClick={onMinimize}
              aria-label={t("whatsNew.card.minimize")}
            >
              <HugeiconsIcon icon={ArrowShrink02Icon} className="wn-pause-glyph" strokeWidth={2} />
            </button>
          ) : (
            <button
              className="wn-pause"
              type="button"
              onClick={() => setPaused((value) => !value)}
              aria-label={paused ? t("whatsNew.card.play") : t("whatsNew.card.pause")}
              aria-pressed={paused}
            >
              <span className={paused ? "wn-play-triangle" : "wn-pause-bars"} aria-hidden="true" />
            </button>
          )}
        </div>

        <div className="wn-visual">
          <canvas ref={canvasRef} role="img" aria-label={t("whatsNew.card.speakingAlt")} />
          {entries.length > 1 && (
            <>
              <button
                type="button"
                className="wn-edge wn-edge-prev"
                onClick={() => onSelect((index - 1 + entries.length) % entries.length)}
                aria-label={t("whatsNew.card.prev")}
              >
                <HugeiconsIcon icon={ArrowLeft01Icon} strokeWidth={2.2} />
              </button>
              <button
                type="button"
                className="wn-edge wn-edge-next"
                onClick={() => onSelect((index + 1) % entries.length)}
                aria-label={t("whatsNew.card.next")}
              >
                <HugeiconsIcon icon={ArrowRight01Icon} strokeWidth={2.2} />
              </button>
            </>
          )}
        </div>

        <div className="wn-body" aria-live="polite">
          <span className="sr-only">{t("whatsNew.card.pageAria", { i: index + 1 })}</span>
          {
}
          <p className="wn-kicker" lang={locale} style={{ textTransform: "uppercase" }}>
            {t(`whatsNew.kind.${entry.kind}`)}
          </p>
          {
}
          <h3 id={titleId}>
            <button
              type="button"
              className="wn-titlelink"
              onClick={() => onGo(`/whats-new#${entry.id}`)}
            >
              {pick(entry.title, locale)}
            </button>
          </h3>
          <button
            className="wn-cta"
            type="button"
            onClick={() => (entry.to ? onGo(entry.to) : onOpenAll())}
          >
            {t("whatsNew.card.discover")}
            <span className="wn-arrow" aria-hidden="true">
              ↗
            </span>
          </button>
        </div>
      </aside>
    </div>
  )
}
