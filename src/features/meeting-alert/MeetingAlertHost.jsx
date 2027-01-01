import { useEffect } from "react"
import { formatCountdown } from "@/features/meeting-alert/lib/meetingAlert"
import { useWelcomeOpen } from "@/lib/welcomeGate"
import { MeetingCountdown } from "./MeetingCountdown"
import { MeetingCountdownPill } from "./MeetingCountdownPill"
import { useMeetingAlert } from "./useMeetingAlert"

const PREFIX = /^⏱ [^·]+· /

export function MeetingAlertHost() {
  const alert = useMeetingAlert()
  const label = alert.event
    ? alert.phase === "started"
      ? "▶"
      : formatCountdown(alert.msLeft)
    : null

  useEffect(() => {
    if (!label) return undefined
    const base = document.title.replace(PREFIX, "")
    document.title = `⏱ ${label} · ${base}`
    return () => {
      document.title = document.title.replace(PREFIX, "")
    }
  }, [label])

  const welcomeOpen = useWelcomeOpen()
  if (!alert.event || welcomeOpen) return null
  return alert.cardOpen ? (
    <MeetingCountdown alert={alert} />
  ) : (
    <MeetingCountdownPill alert={alert} />
  )
}
