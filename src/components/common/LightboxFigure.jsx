import { useEffect, useRef, useState } from "react"
import { fitRotated, normalizeAngle } from "@/lib/imageRotate"
import { cn } from "@/lib/utils"
import { LightboxCaption } from "./LightboxCaption"
import { LightboxTools } from "./LightboxTools"
import { useLightboxKeys } from "./useLightboxKeys"
import { useSpin } from "./useSpin"
import { useZoomPan } from "./useZoomPan"

const EASE = "transition-transform duration-200 ease-out motion-reduce:transition-none"

function useBoxSize(ref) {
  const [size, setSize] = useState(null)
  useEffect(() => {
    const el = ref.current
    if (!el || typeof ResizeObserver === "undefined") return
    const ro = new ResizeObserver(([entry]) => {
      const { width, height } = entry.contentRect
      setSize((s) => (s && s.width === width && s.height === height ? s : { width, height }))
    })
    ro.observe(el)
    return () => ro.disconnect()
  }, [ref])
  return size
}

export function LightboxFigure({ view, many, onRotate, zoomable, onStep }) {
  const frameRef = useRef(null)
  const frame = useBoxSize(frameRef)
  const { item } = view
  const [naturals, setNaturals] = useState({})
  const natural = naturals[item.url]
  const angle = normalizeAngle(item.rotate)
  const spin = useSpin(angle, item.id)
  const fit = natural && frame ? fitRotated(natural, angle, frame) : null
  const rotate = onRotate && item.rotatable !== false ? (step) => onRotate(item.id, step) : null
  const zoom = useZoomPan({
    frameRef,
    size: fit?.box,
    enabled: Boolean(zoomable && fit),
    resetKey: `${item.id}|${angle}|${frame?.width}x${frame?.height}`,
    onSwipe: many ? onStep : undefined,
  })
  useLightboxKeys(frameRef, { rotate, zoom })

  const onLoad = (e) => {
    const { naturalWidth: width, naturalHeight: height } = e.currentTarget
    if (width && height) setNaturals((m) => ({ ...m, [item.url]: { width, height } }))
  }

  return (
    <figure className="relative z-10 m-0 grid size-full grid-cols-1 grid-rows-[minmax(0,1fr)_auto_auto] justify-items-center gap-x-3 shortest:grid-cols-[1fr_auto_auto_1fr] shortest:grid-rows-[minmax(0,1fr)_auto]">
      { }
      <div
        ref={frameRef}
        className="pointer-events-none relative col-span-full grid size-full min-h-0 place-items-center justify-self-stretch"
      >
        {fit ? (
          <div
            {...zoom.handlers}
            className={cn(
              "pointer-events-auto relative select-none",
              zoom.enabled && "touch-none",
              zoom.enabled &&
                (zoom.dragging
                  ? "cursor-grabbing"
                  : zoom.zoomed
                    ? "cursor-grab"
                    : "cursor-zoom-in"),
              zoom.ease ? EASE : "transition-none",
            )}
            style={{
              width: fit.box.width,
              height: fit.box.height,
              transform: `translate(${zoom.x}px, ${zoom.y}px) scale(${zoom.scale})`,
            }}
          >
            <img
              key={item.id}
              src={item.url}
              alt={item.name || ""}
              draggable={false}
              className={cn(
                "absolute max-w-none rounded-xl bg-black/20 shadow-2xl ring-1 ring-white/15",
                EASE,
              )}
              style={{
                width: fit.img.width,
                height: fit.img.height,
                left: (fit.box.width - fit.img.width) / 2,
                top: (fit.box.height - fit.img.height) / 2,
                transform: `rotate(${spin}deg) scale(${fit.k})`,
              }}
            />
          </div>
        ) : (
          <img
            key={item.id}
            src={item.url}
            alt=""
            aria-hidden
            onLoad={onLoad}
            className="invisible absolute size-0"
          />
        )}
      </div>
      {(rotate || zoomable) && (
        <LightboxTools
          rotate={rotate}
          zoom={zoomable ? zoom : null}
          className="relative z-10 mt-3 shortest:col-start-2"
        />
      )}
      <LightboxCaption
        view={view}
        many={many}
        className={cn(
          "relative z-10 mt-2",
          (rotate || zoomable) &&
            "shortest:col-start-3 shortest:row-start-2 shortest:mt-3 shortest:self-center",
        )}
      />
    </figure>
  )
}
