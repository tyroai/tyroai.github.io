import { useState } from "react"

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
