import { useState } from "react"

/**
 * Kürenin "TYRO'ya anlat"ının durumu: `used` ilk açılıştan sonra true (pencere tembel iner, sonra
 * çizili kalır). Anlat yalnız Türkçe anlar: öteki dillerde `show` yok (menü "TYRO'ya sor"da kalır).
 */
export function useTellWindow(locale) {
  const [open, setOpen] = useState(false)
  const [used, setUsed] = useState(false)
  const show =
    locale === "tr"
      ? () => {
          setUsed(true)
          setOpen(true)
        }
      : undefined
  return { show, open, setOpen, used }
}
