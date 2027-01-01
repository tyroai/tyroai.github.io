import { useEffect, useState } from "react"
import { markWelcomeSeen, welcomeDue } from "./welcomeSeen"

export function useWelcome(params) {
  const [open, setOpen] = useState(() => {
    if (params.get("tour")) return false
    return welcomeDue() || (import.meta.env.DEV && params.get("welcome") === "1")
  })
  useEffect(() => {
    if (open) markWelcomeSeen()
  }, [open])
  return { open, close: () => setOpen(false) }
}
