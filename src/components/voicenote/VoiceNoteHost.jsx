import { lazy, Suspense, useEffect, useState } from "react"
import { VOICE_EVENT } from "./voiceIntent"

const UNMOUNT_MS = 700

const OwnBoardVoiceNote = lazy(() => import("./OwnBoardVoiceNote"))

export function VoiceNoteHost() {
  const [open, setOpen] = useState(false)
  const [used, setUsed] = useState(false)
  useEffect(() => {
    const on = () => {
      setUsed(true)
      setOpen(true)
    }
    window.addEventListener(VOICE_EVENT, on)
    return () => window.removeEventListener(VOICE_EVENT, on)
  }, [])
  useEffect(() => {
    if (open || !used) return undefined
    const id = setTimeout(() => setUsed(false), UNMOUNT_MS)
    return () => clearTimeout(id)
  }, [open, used])
  if (!used) return null
  return (
    <Suspense fallback={null}>
      <OwnBoardVoiceNote open={open} onClose={() => setOpen(false)} />
    </Suspense>
  )
}
