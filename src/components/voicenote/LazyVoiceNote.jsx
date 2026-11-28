import { lazy, Suspense, useState } from "react"

const VoiceNoteDialog = lazy(() =>
  import("./VoiceNoteDialog").then((m) => ({ default: m.VoiceNoteDialog })),
)

/**
 * Sesli not penceresi ayrı parçada (kayıt, okuyucu, maddeler): açan sayfa onsuz yüklenir. İlk
 * açılıştan sonra hep çizilir (kapanış animasyonu). `board`: `useTodoBoard`.
 */
export function LazyVoiceNote({ open, board, onClose }) {
  const [used, setUsed] = useState(open)
  if (open && !used) setUsed(true)
  if (!used) return null
  return (
    <Suspense fallback={null}>
      <VoiceNoteDialog open={open} board={board} onClose={onClose} />
    </Suspense>
  )
}
