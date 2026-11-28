import { lazy, Suspense, useEffect, useState } from "react"
import { VOICE_EVENT } from "./voiceIntent"

const OwnBoardVoiceNote = lazy(() => import("./OwnBoardVoiceNote"))

/**
 * Header'da duran sesli not yuvası: `requestVoiceNote()` (Denetim Merkezi kutucuğu) pencereyi açar.
 * Kodu ve To Do panosu ilk istekte iner; sonra kapanış animasyonu için çizili kalır.
 */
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
  if (!used) return null
  return (
    <Suspense fallback={null}>
      <OwnBoardVoiceNote open={open} onClose={() => setOpen(false)} />
    </Suspense>
  )
}
