import { useCallback, useEffect, useId, useRef, useState } from "react"
import { roomiestSide } from "@/lib/placement"

let openTip = null

export function useHoverPopover({ openDelay = 90, closeDelay = 160, side, prefer, size } = {}) {
  const id = useId()
  const [open, setOpenState] = useState(false)
  const [placed, setPlaced] = useState(side)
  const target = useRef(null)
  const preferKey = prefer?.join(",") ?? side
  const timer = useRef(null)
  const pointer = useRef("")
  const how = useRef("")

  const setOpen = useCallback(
    (next) => {
      if (next && preferKey && size && target.current?.isConnected) {
        setPlaced(roomiestSide(target.current.getBoundingClientRect(), size, preferKey.split(",")))
      }
      if (next) {
        if (openTip && openTip.id !== id) openTip.close()
        openTip = {
          id,
          close: () => {
            clearTimeout(timer.current)
            setOpenState(false)
          },
        }
      } else if (openTip?.id === id) {
        openTip = null
      }
      setOpenState(next)
    },
    [id, preferKey, size?.width, size?.height],
  )

  useEffect(
    () => () => {
      clearTimeout(timer.current)
      if (openTip?.id === id) openTip = null
    },
    [id],
  )

  const later = useCallback(
    (next, ms) => {
      clearTimeout(timer.current)
      const delay = next && openTip && openTip.id !== id ? 0 : ms
      timer.current = setTimeout(() => {
        if (next) how.current = "hover"
        setOpen(next)
      }, delay)
    },
    [id, setOpen],
  )

  const close = useCallback(() => {
    clearTimeout(timer.current)
    setOpen(false)
  }, [setOpen])

  const onOpenChange = useCallback(
    (next) => {
      clearTimeout(timer.current)
      if (next) how.current = pointer.current || "keyboard"
      pointer.current = ""
      setOpen(next)
    },
    [setOpen],
  )

  const triggerProps = {
    onPointerDown: (e) => {
      pointer.current = e.pointerType
      target.current = e.currentTarget
    },
    onKeyDown: (e) => {
      pointer.current = ""
      target.current = e.currentTarget
    },
    onPointerEnter: (e) => {
      target.current = e.currentTarget
      if (e.pointerType === "mouse") later(true, openDelay)
    },
    onPointerLeave: (e) => {
      if (e.pointerType === "mouse") later(false, closeDelay)
    },
    onClick: (e) => {
      if (pointer.current !== "mouse") return
      e.preventDefault()
      clearTimeout(timer.current)
      how.current = "mouse"
      pointer.current = ""
      setOpen(true)
    },
  }

  const contentProps = {
    onPointerEnter: (e) => {
      if (e.pointerType === "mouse") clearTimeout(timer.current)
    },
    onPointerLeave: (e) => {
      if (e.pointerType === "mouse") later(false, closeDelay)
    },
    onOpenAutoFocus: (e) => {
      if (how.current !== "keyboard") e.preventDefault()
    },
    onCloseAutoFocus: (e) => {
      if (how.current !== "keyboard") e.preventDefault()
    },
    onEscapeKeyDown: (e) => e.stopPropagation(),
  }

  return { open, onOpenChange, close, triggerProps, contentProps, side: placed }
}
