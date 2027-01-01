import { Suspense, lazy, useCallback, useEffect, useMemo, useRef, useState } from "react"
import { useLocale } from "@/hooks/useLocale"
import { useIsMobile } from "@/hooks/use-mobile"
import { useToastAvoid } from "@/hooks/useToastAvoid"
import { useVisualViewport } from "@/hooks/useVisualViewport"
import { cn } from "@/lib/utils"
import { DockBarContext } from "./dockBar"
import { useDockModal } from "./useDockModal"

const Tour = lazy(() =>
  import("@/components/tour/Tour")
    .then((m) => ({ default: m.Tour }))
    .catch(() => ({ default: () => null })),
)


const STORAGE_KEY = "tyro-chatdock-width"
const MIN_WIDTH = 340
const MAX_WIDTH = 760
const DEFAULT_WIDTH = 420
const WIDE_WIDTH = 640

function readWidth() {
  if (typeof window === "undefined") return DEFAULT_WIDTH
  const raw = Number(window.localStorage.getItem(STORAGE_KEY))
  if (!Number.isFinite(raw) || raw <= 0) return DEFAULT_WIDTH
  return Math.min(MAX_WIDTH, Math.max(MIN_WIDTH, raw))
}

export function ChatDock({ mode = "hidden", onClose, onExpandToPage, children }) {
  const open = mode === "dock"
  const isPage = mode === "page"
  const { t } = useLocale()
  const isMobile = useIsMobile()
  const { height: viewportHeight, offsetTop: viewportTop, keyboardUp } = useVisualViewport()
  const [width, setWidth] = useState(readWidth)
  const dragging = useRef(false)
  const asideRef = useRef(null)
  useToastAvoid(asideRef, "right")
  const backdropRef = useRef(null)
  useDockModal(open && isMobile, asideRef, backdropRef, onClose)
  const viaKeyboard = useRef(false)
  useEffect(() => {
    if (!open) return undefined
    const key = () => (viaKeyboard.current = true)
    const pointer = () => (viaKeyboard.current = false)
    window.addEventListener("keydown", key, true)
    window.addEventListener("pointerdown", pointer, true)
    return () => {
      window.removeEventListener("keydown", key, true)
      window.removeEventListener("pointerdown", pointer, true)
    }
  }, [open])
  const wasOpen = useRef(open)
  useEffect(() => {
    const closed = wasOpen.current && mode === "hidden"
    wasOpen.current = open
    if (!closed || isMobile || !viaKeyboard.current) return
    const el = document.activeElement
    if (!el || el === document.body || asideRef.current?.contains(el))
      document.querySelector("[data-dock-toggle]")?.focus()
  }, [open, mode, isMobile])

  const [maxAllowed, setMaxAllowed] = useState(MAX_WIDTH)
  useEffect(() => {
    function measure() {
      setMaxAllowed(Math.max(MIN_WIDTH, Math.min(MAX_WIDTH, window.innerWidth * 0.6)))
    }
    measure()
    window.addEventListener("resize", measure)
    return () => window.removeEventListener("resize", measure)
  }, [])

  const effectiveWidth = Math.min(width, maxAllowed)

  useEffect(() => {
    if (typeof window === "undefined") return
    window.localStorage.setItem(STORAGE_KEY, String(width))
  }, [width])

  useEffect(() => {
    if (!open) return
    function onKey(e) {
      if (e.key === "Escape" && !e.defaultPrevented) onClose?.()
    }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [open, onClose])

  const startDrag = useCallback(
    (e) => {
      e.preventDefault()
      dragging.current = true
      const startX = e.clientX ?? e.touches?.[0]?.clientX ?? 0
      const startWidth = effectiveWidth
      function onMove(ev) {
        if (!dragging.current) return
        const x = ev.clientX ?? ev.touches?.[0]?.clientX ?? 0
        const next = startWidth + (startX - x)
        setWidth(Math.min(maxAllowed, Math.max(MIN_WIDTH, next)))
      }
      function onUp() {
        dragging.current = false
        document.body.style.removeProperty("cursor")
        document.body.style.removeProperty("user-select")
        window.removeEventListener("pointermove", onMove)
        window.removeEventListener("pointerup", onUp)
      }
      document.body.style.cursor = "col-resize"
      document.body.style.userSelect = "none"
      window.addEventListener("pointermove", onMove)
      window.addEventListener("pointerup", onUp)
    },
    [effectiveWidth, maxAllowed],
  )

  const isWide = effectiveWidth >= WIDE_WIDTH - 1
  const bar = useMemo(
    () =>
      open
        ? {
            wide: isWide,
            canWiden: !isMobile,
            onWiden: () => setWidth(isWide ? DEFAULT_WIDTH : WIDE_WIDTH),
            onExpand: onExpandToPage,
            onClose,
          }
        : null,
    [open, isWide, isMobile, onExpandToPage, onClose],
  )

  return (
    <>
      {
}
      {open && isMobile && (
        <div
          ref={backdropRef}
          aria-hidden="true"
          data-scrim=""
          onClick={onClose}
          className="fixed inset-0 z-40 bg-foreground/20 backdrop-blur-[2px]"
        />
      )}

      <aside
        ref={asideRef}
        aria-label={t("chatDock.title")}
        aria-hidden={mode === "hidden"}
        tabIndex={open && isMobile ? -1 : undefined}
        data-state={mode}
        data-keyboard={keyboardUp ? "up" : undefined}
        style={
          open
            ? isMobile
              ?
                viewportHeight
                ? {
                    top: viewportTop,
                    height: viewportHeight,
                    ...(keyboardUp ? { paddingBottom: 0 } : null),
                  }
                : undefined
              : { width: effectiveWidth }
            : undefined
        }
        className={cn(
          "relative flex min-h-0 flex-col overflow-hidden bg-background outline-none",
          isPage ? "min-w-0 flex-1" : "shrink-0 transition-[width,transform] duration-200 ease-out",
          !open && !isPage && "pointer-events-none w-0 border-l-0",
          open && "border-l border-border",
          isMobile &&
            open &&
            "fixed top-0 right-0 z-50 h-[100dvh] w-[min(92vw,26rem)] shadow-2xl " +
              "pt-[env(safe-area-inset-top)] pb-[env(safe-area-inset-bottom)]",
          isMobile && !open && !isPage && "fixed inset-y-0 right-0 z-50 w-0",
        )}
      >
        {
}
        {open && !isMobile && (
          <div
            role="separator"
            aria-orientation="vertical"
            aria-label={t("chatDock.resize")}
            onPointerDown={startDrag}
            onDoubleClick={() => setWidth(isWide ? DEFAULT_WIDTH : WIDE_WIDTH)}
            className={cn(
              "group absolute inset-y-0 left-0 z-20 w-1.5 -translate-x-1/2 cursor-col-resize",
              "before:absolute before:inset-y-0 before:left-1/2 before:w-px before:-translate-x-1/2",
              "before:bg-transparent before:transition hover:before:bg-brand/60",
            )}
          />
        )}

        {
}
        <div className={cn("flex min-h-0 flex-1 flex-col", !open && !isPage && "hidden")}>
          { }
          <DockBarContext.Provider value={bar}>{children}</DockBarContext.Provider>
        </div>
      </aside>
      { }
      {mode !== "hidden" && (
        <Suspense fallback={null}>
          <Tour id="chat" page={isPage} />
        </Suspense>
      )}
    </>
  )
}
