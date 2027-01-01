import { lazy, Suspense, useState } from "react"
import { loadMeeting } from "./meetingLoader"

const MeetingDialog = lazy(() => loadMeeting().then((m) => ({ default: m.MeetingDialog })))

export function LazyMeetingDialog({ target, onClose }) {
  const [used, setUsed] = useState(Boolean(target))
  if (target && !used) setUsed(true)
  if (!used) return null
  return (
    <Suspense fallback={null}>
      <MeetingDialog target={target} onClose={onClose} />
    </Suspense>
  )
}
