// Dik tablet: enstrüman yan yana sığmaz, telefondaki gibi alt alta dizilir; kabuk tablet kalır (kitin usePhone'u 760 px'te döner).
import { useSyncExternalStore } from "react"

const NARROW = matchMedia("(max-width: 900px)"), sub = (f) => { NARROW.addEventListener("change", f); return () => NARROW.removeEventListener("change", f) }
export const useNarrow = () => useSyncExternalStore(sub, () => NARROW.matches)
