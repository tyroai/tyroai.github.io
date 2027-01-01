import { useCallback, useState } from "react"
import { SLIDES } from "./deck"

const KEY = "tyro-ticket-slides"
const read = () => {
  try {
    const list = JSON.parse(localStorage.getItem(KEY) ?? "[]")
    return Array.isArray(list) ? list.filter((k) => SLIDES.includes(k)) : []
  } catch {
    return []
  }
}

/** Sunumda istemediğin slaytlar; bu tarayıcıda hatırlanır (kişisel veri değil, yalnız slayt adları). */
export function useHiddenSlides() {
  const [hidden, setHidden] = useState(read)
  const toggle = useCallback((key) => {
    setHidden((list) => {
      const next = list.includes(key) ? list.filter((k) => k !== key) : [...list, key]
      try {
        localStorage.setItem(KEY, JSON.stringify(next))
      } catch {
        // Depo kapalıysa seçim yalnız bu açılışta geçerli.
      }
      return next
    })
  }, [])
  return [hidden, toggle]
}
