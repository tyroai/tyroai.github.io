import { useEffect } from "react"
import { registerToastAvoid } from "@/lib/toastAvoid"

export function useToastAvoid(ref, side) {
  useEffect(() => {
    const el = ref.current
    if (!el) return undefined
    return registerToastAvoid(el, side)
  }, [ref, side])
}
