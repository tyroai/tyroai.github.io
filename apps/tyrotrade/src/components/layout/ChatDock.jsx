import { useCallback, useEffect, useRef, useState } from "react"
import { HugeiconsIcon } from "@hugeicons/react"
import Robot01Icon from "@hugeicons/core-free-icons/Robot01Icon"
import { Robot01Icon as AnimatedRobotIcon } from "@/components/ui/robot-01"
import { useAnimatedIcon } from "@/hooks/useAnimatedIcon"
import Cancel01Icon from "@hugeicons/core-free-icons/Cancel01Icon"
import HorizontalResizeIcon from "@hugeicons/core-free-icons/HorizontalResizeIcon"
import SquareArrowExpand01Icon from "@hugeicons/core-free-icons/SquareArrowExpand01Icon"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { useLocale } from "@/hooks/useLocale"
import { useIsMobile } from "@/hooks/use-mobile"
import { useVisualViewport } from "@/hooks/useVisualViewport"
import { cn } from "@/lib/utils"


const STORAGE_KEY = "tyrotrade-chatdock-width"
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
  const { icon: tyroIcon, hoverProps: tyroHover } = useAnimatedIcon({
    icon: Robot01Icon,
    animatedIcon: AnimatedRobotIcon,
  })
  const isMobile = useIsMobile()
  const { height: viewportHeight, offsetTop: viewportTop, keyboardUp } = useVisualViewport()
  const [width, setWidth] = useState(readWidth)
  const dragging = useRef(false)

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
      if (e.key === "Escape") onClose?.()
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

  return (
    <>
      {
}
      {open && isMobile && (
        <div
          aria-hidden="true"
          data-chat-scrim
          onClick={onClose}
          className="fixed inset-0 z-40 bg-foreground/20 backdrop-blur-[2px]"
        />
      )}

      <aside
        aria-label={t("chatDock.title")}
        aria-hidden={mode === "hidden"}
        data-state={mode}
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
          "relative flex min-h-0 flex-col overflow-hidden bg-background",
          isPage
            ? "notch-gutter min-w-0 flex-1"
            : "shrink-0 transition-[width,transform] duration-200 ease-out",
          !open && !isPage && "pointer-events-none w-0 border-l-0",
          open && "border-l border-border",
          isMobile &&
            open &&
            "fixed top-0 right-0 z-50 h-[100dvh] w-[min(92vw,26rem)] shadow-2xl " +
              "pt-[env(safe-area-inset-top)] pb-[env(safe-area-inset-bottom)]",
          isMobile && !open && !isPage && "fixed inset-y-0 right-0 z-50 w-0",
        )}
      >
        {open && (
          <>
            {
}
            {!isMobile && (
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

            <header
              {...tyroHover}
              className="flex h-12 shrink-0 items-center gap-1 border-b border-border px-3"
            >
              {
}
              <span className="grid place-items-center text-brand [&_svg]:!size-[1.125rem]">
                {tyroIcon}
              </span>
              <h2 className="ml-1 flex-1 truncate text-[0.8125rem] font-semibold">
                {t("chatDock.title")}
              </h2>

              {!isMobile && (
                <Tooltip>
                  <TooltipTrigger asChild>
                    <button
                      type="button"
                      onClick={() => setWidth(isWide ? DEFAULT_WIDTH : WIDE_WIDTH)}
                      aria-label={t(isWide ? "chatDock.narrow" : "chatDock.widen")}
                      className="grid size-7 place-items-center rounded-md text-muted-foreground transition hover:bg-accent/60 hover:text-foreground"
                    >
                      {
}
                      <HugeiconsIcon
                        icon={HorizontalResizeIcon}
                        className="size-4"
                        strokeWidth={1.9}
                      />
                    </button>
                  </TooltipTrigger>
                  <TooltipContent>{t(isWide ? "chatDock.narrow" : "chatDock.widen")}</TooltipContent>
                </Tooltip>
              )}

              <Tooltip>
                <TooltipTrigger asChild>
                  <button
                    type="button"
                    onClick={onExpandToPage}
                    aria-label={t("chatDock.openFull")}
                    className="grid size-7 place-items-center rounded-md text-muted-foreground transition hover:bg-accent/60 hover:text-foreground"
                  >
                    {
}
                    <HugeiconsIcon
                      icon={SquareArrowExpand01Icon}
                      className="size-4"
                      strokeWidth={1.9}
                    />
                  </button>
                </TooltipTrigger>
                <TooltipContent>{t("chatDock.openFull")}</TooltipContent>
              </Tooltip>

              <Tooltip>
                <TooltipTrigger asChild>
                  <button
                    type="button"
                    onClick={onClose}
                    aria-label={t("chatDock.close")}
                    className="grid size-7 place-items-center rounded-md text-muted-foreground transition hover:bg-accent/60 hover:text-foreground"
                  >
                    <HugeiconsIcon icon={Cancel01Icon} className="size-4" strokeWidth={1.9} />
                  </button>
                </TooltipTrigger>
                <TooltipContent>{t("chatDock.close")}</TooltipContent>
              </Tooltip>
            </header>
          </>
        )}

        {
}
        <div className={cn("flex min-h-0 min-w-0 flex-1 flex-col", !open && !isPage && "hidden")}>
          {children}
        </div>
      </aside>
    </>
  )
}
