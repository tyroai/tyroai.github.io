import "@/lib/i18n/tibot"
import { useEffect } from "react"
import { loadTickets } from "@/lib/tibot/tibotApi"

export default function TibotTrayFace({ children }) {
  useEffect(() => {
    loadTickets().catch(() => {})
  }, [])
  return children
}
