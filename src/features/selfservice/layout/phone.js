import { createContext, useContext, useLayoutEffect, useState } from "react"
import { useIsMobile } from "@/hooks/use-mobile"
import { useMediaQuery } from "@/hooks/useMediaQuery"

export const PHONE_MAX = 640
const SHORT_TOUCH = "(max-height: 500px) and (pointer: coarse)"
const COARSE = "(pointer: coarse)"

export const PhoneContext = createContext(false)

export const usePhone = () => useContext(PhoneContext)

const HERO_MID_REM = 48
const HERO_WIDE_REM = 64
const SHORT = "(max-height: 500px)"

const rootPx = () => parseFloat(getComputedStyle(document.documentElement).fontSize) || 16

function bandOf(width) {
  const rem = rootPx()
  return width >= HERO_WIDE_REM * rem ? "wide" : width >= HERO_MID_REM * rem ? "mid" : "narrow"
}

export function usePhoneLayout(ref) {
  return usePageLayout(ref).phone
}

export function usePageLayout(ref) {
  const mobile = useIsMobile()
  const coarse = useMediaQuery(COARSE)
  const shortTouch = useMediaQuery(SHORT_TOUCH)
  const short = useMediaQuery(SHORT)
  const [box, setBox] = useState(() => {
    const width = typeof window !== "undefined" ? window.innerWidth : 0
    return { narrow: width < PHONE_MAX, band: width ? bandOf(width) : "wide" }
  })
  useLayoutEffect(() => {
    const el = ref.current
    if (!el) return undefined
    const read = () => {
      const width = el.getBoundingClientRect().width
      const next = { narrow: width < PHONE_MAX, band: bandOf(width) }
      setBox((prev) => (prev.narrow === next.narrow && prev.band === next.band ? prev : next))
    }
    read()
    window.addEventListener("resize", read)
    if (typeof ResizeObserver === "undefined")
      return () => window.removeEventListener("resize", read)
    const observer = new ResizeObserver(read)
    observer.observe(el)
    return () => {
      observer.disconnect()
      window.removeEventListener("resize", read)
    }
  }, [ref])
  const phone = shortTouch || ((mobile || coarse) && box.narrow)
  const hero = short ? "short" : phone ? "narrow" : box.band
  return { phone, hero }
}
