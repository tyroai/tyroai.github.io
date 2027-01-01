import { useCallback, useEffect, useRef, useState } from "react"
import { Popover, PopoverAnchor, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { roomiestSide } from "@/lib/placement"
import { cn } from "@/lib/utils"
import { PreviewContent } from "./PreviewContent"
import { PREVIEW_KIND, previewLabel } from "./previewKinds"

const DWELL_MS = 320

function useDwell(fire) {
  const timer = useRef(null)
  useEffect(() => () => clearTimeout(timer.current), [])
  const onPointerEnter = useCallback(
    (e) => {
      if (e.pointerType !== "mouse") return
      const row = e.currentTarget
      clearTimeout(timer.current)
      timer.current = setTimeout(() => row.isConnected && fire(row), DWELL_MS)
    },
    [fire],
  )
  const onPointerLeave = useCallback(() => clearTimeout(timer.current), [])
  return { onPointerEnter, onPointerLeave }
}

export function SidePreview({
  kind,
  item,
  open,
  onOpenChange,
  mobile,
  sides = ["right", "left"],
  children,
}) {
  const conf = PREVIEW_KIND[kind]
  const [placed, setPlaced] = useState("right")
  const side = placed === "left" || placed === "right"
  const place = (row) => setPlaced(roomiestSide(row.getBoundingClientRect(), conf.size, sides))
  const byHover = useRef(false)
  const { onPointerEnter, onPointerLeave } = useDwell((row) => {
    if (open) return
    byHover.current = true
    place(row)
    onOpenChange(true)
  })
  const hover = mobile ? null : { onPointerEnter, onPointerLeave }
  const wrap = (button) =>
    mobile ? (
      button
    ) : (
      <PopoverTrigger
        asChild
        onClick={(e) => {
          byHover.current = false
          place(e.currentTarget.closest("li") ?? e.currentTarget)
        }}
      >
        {button}
      </PopoverTrigger>
    )
  return (
    <Popover open={!mobile && open} onOpenChange={onOpenChange}>
      <PopoverAnchor asChild>{children(wrap, hover)}</PopoverAnchor>
      {!mobile && (
        <PopoverContent
          side={placed}
          align={side ? "start" : "center"}
          sideOffset={side ? 28 : 8}
          collisionPadding={12}
          aria-label={previewLabel(kind, item)}
          onOpenAutoFocus={(e) => {
            if (!document.activeElement?.matches?.(":focus-visible")) e.preventDefault()
          }}
          onCloseAutoFocus={(e) => {
            if (byHover.current) e.preventDefault()
          }}
          className={cn(
            "max-h-[var(--radix-popover-content-available-height)] gap-0 overscroll-contain p-0 [scrollbar-gutter:auto]!",
            conf.className,
          )}
        >
          <PreviewContent kind={kind} item={item} onDone={() => onOpenChange(false)} />
        </PopoverContent>
      )}
    </Popover>
  )
}
