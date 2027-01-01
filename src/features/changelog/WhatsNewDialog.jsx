import { useNavigate } from "react-router-dom"
import { useWelcomeOpen } from "@/lib/welcomeGate"
import { KIND_ORDER } from "./entryText"
import { WhatsNewSheet } from "./dialog/WhatsNewSheet"
import { useWhatsNewDialog } from "./hooks/useWhatsNewDialog"

const MAX_IN_DIALOG = 5

export function WhatsNewDialog() {
  const navigate = useNavigate()
  const [shown, setShown] = useWhatsNewDialog()
  const welcomeOpen = useWelcomeOpen()

  if (!shown?.items?.length || welcomeOpen) return null
  const items = [...shown.items].sort(
    (a, b) => (KIND_ORDER[a.kind] ?? 99) - (KIND_ORDER[b.kind] ?? 99),
  )
  const close = () => setShown(null)
  const go = (to) => {
    setShown(null)
    navigate(to)
  }

  return (
    <WhatsNewSheet
      mode={shown.mode}
      items={items.slice(0, MAX_IN_DIALOG)}
      extra={Math.max(0, items.length - MAX_IN_DIALOG)}
      newestDate={shown.items[0].date}
      onClose={close}
      onGo={go}
    />
  )
}
