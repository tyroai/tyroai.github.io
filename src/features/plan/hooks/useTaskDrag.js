import { useCallback, useEffect, useRef } from "react"
import { bindDrag, bindDragPreview, createAutoScroll, dragThreshold } from "@ui-sdk/core"

const TARGET = "[data-plan-drop]"

export function useTaskDrag(onDrop) {
  const stop = useRef(null)
  const dragged = useRef(false)
  useEffect(() => () => stop.current?.(), [])

  return useCallback(
    (id) => ({
      draggable: false,
      onClickCapture: (event) => {
        if (!dragged.current) return
        dragged.current = false
        event.preventDefault()
        event.stopPropagation()
      },
      onPointerDown: (event) => {
        if (event.button !== 0 || event.pointerType === "touch") return
        if (event.target.closest("[data-no-drag]")) return
        const el = event.currentTarget
        let preview = null
        let over = null
        const scroll = createAutoScroll({ edge: 48, speed: 16, ignore: () => preview?.el })
        const setOver = (next) => {
          if (next === over) return
          over?.removeAttribute("data-over")
          over = next
          over?.setAttribute("data-over", "")
          preview?.el.toggleAttribute("data-over", Boolean(over))
        }
        const finish = () => {
          scroll.stop()
          preview?.remove()
          over?.removeAttribute("data-over")
          el.removeAttribute("data-dragging")
          document.documentElement.removeAttribute("data-plan-dragging")
        }
        stop.current?.()
        const end = bindDrag(el, event.nativeEvent, {
          threshold: dragThreshold,
          cancelOnEscape: true,
          onStart: (e) => {
            dragged.current = true
            preview = bindDragPreview(el, { x: e.clientX, y: e.clientY })
            el.setAttribute("data-dragging", "")
            document.documentElement.setAttribute("data-plan-dragging", "")
          },
          onMove: ({ x, y }) => {
            preview?.move(x, y)
            scroll.update(x, y)
            setOver(document.elementFromPoint(x, y)?.closest(TARGET) ?? null)
          },
          onEnd: (_event, canceled) => {
            const key = over?.getAttribute("data-plan-drop")
            finish()
            stop.current = null
            if (!canceled && key) onDrop(id, key)
            setTimeout(() => (dragged.current = false), 0)
          },
        })
        stop.current = () => {
          end()
          finish()
        }
      },
    }),
    [onDrop],
  )
}
