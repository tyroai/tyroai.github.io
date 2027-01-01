import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react"
import { onOpenChat, requestFocusComposer } from "@/lib/chatBus"

const NEAR_BOTTOM_THRESHOLD_PX = 120

export function useChatScroll({ messages, onScreen }) {
  const [isNearBottom, setIsNearBottom] = useState(true)
  const [unread, setUnread] = useState(0)
  const scrollRef = useRef(null)

  const isNearBottomRef = useRef(true)
  useEffect(() => {
    isNearBottomRef.current = isNearBottom
  }, [isNearBottom])

  const contentRef = useRef(null)
  const resizeObsRef = useRef(null)
  const attachContentRef = useCallback((node) => {
    contentRef.current = node
    if (resizeObsRef.current) {
      resizeObsRef.current.disconnect()
      resizeObsRef.current = null
    }
    if (node && typeof ResizeObserver !== "undefined") {
      const ro = new ResizeObserver(() => {
        const scroller = scrollRef.current
        if (scroller && isNearBottomRef.current) scroller.scrollTop = scroller.scrollHeight
      })
      ro.observe(node)
      resizeObsRef.current = ro
    }
  }, [])

  const scrollerObsRef = useRef(null)
  const attachScrollRef = useCallback((node) => {
    scrollRef.current = node
    if (scrollerObsRef.current) {
      scrollerObsRef.current.disconnect()
      scrollerObsRef.current = null
    }
    if (node && typeof ResizeObserver !== "undefined") {
      const ro = new ResizeObserver(() => {
        if (isNearBottomRef.current) node.scrollTop = node.scrollHeight
      })
      ro.observe(node)
      scrollerObsRef.current = ro
    }
  }, [])

  const lastSeenLengthRef = useRef(messages.length)
  useLayoutEffect(() => {
    const el = scrollRef.current
    if (!el) return
    if (isNearBottom) {
      el.scrollTop = el.scrollHeight
      lastSeenLengthRef.current = messages.length
      if (unread !== 0) setUnread(0)
    } else if (messages.length > 0) {
      const last = messages[messages.length - 1]
      if (last?.role !== "user") {
        const next = messages.length - lastSeenLengthRef.current
        if (next !== unread) setUnread(next)
      } else {
        lastSeenLengthRef.current = messages.length
      }
    }
  }, [messages])

  useEffect(() => {
    if (!onScreen) return
    const el = scrollRef.current
    if (!el || !isNearBottomRef.current) return
    const id = requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        const node = scrollRef.current
        if (node) node.scrollTop = node.scrollHeight
      })
    })
    return () => cancelAnimationFrame(id)
  }, [onScreen])

  useEffect(() => {
    return onOpenChat(({ focusComposer } = {}) => {
      setIsNearBottom(true)
      isNearBottomRef.current = true
      requestAnimationFrame(() => {
        const el = scrollRef.current
        if (el) el.scrollTo({ top: el.scrollHeight, behavior: "smooth" })
        if (focusComposer) requestAnimationFrame(requestFocusComposer)
      })
    })
  }, [])

  function handleScroll() {
    const el = scrollRef.current
    if (!el) return
    const distance = el.scrollHeight - el.scrollTop - el.clientHeight
    const near = distance < NEAR_BOTTOM_THRESHOLD_PX
    setIsNearBottom(near)
    if (near) {
      setUnread(0)
      lastSeenLengthRef.current = messages.length
    }
  }

  function scrollToBottom() {
    const el = scrollRef.current
    if (!el) return
    el.scrollTo({ top: el.scrollHeight, behavior: "smooth" })
    setUnread(0)
    setIsNearBottom(true)
    lastSeenLengthRef.current = messages.length
  }

  return {
    isNearBottom,
    setIsNearBottom,
    unread,
    setUnread,
    attachScrollRef,
    attachContentRef,
    handleScroll,
    scrollToBottom,
  }
}
