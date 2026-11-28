import { useState } from "react"

/** Tutamağın etkin hâli: fareyle üstünde ya da klavyeyle odakta. */
export function useHandleActive() {
  const [hover, setHover] = useState(false)
  const [focus, setFocus] = useState(false)
  return [
    hover || focus,
    {
      onPointerEnter: (e) => e.pointerType === "mouse" && setHover(true),
      onPointerLeave: () => setHover(false),
      onFocus: (e) => setFocus(e.currentTarget.matches(":focus-visible")),
      onBlur: () => setFocus(false),
    },
  ]
}
