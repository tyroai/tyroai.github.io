import { useTodoBoard } from "@/hooks/useTodoBoard"
import { VoiceNoteDialog } from "./VoiceNoteDialog"

/** Panosu olmayan yerden (header) açılan sesli not: To Do panosu ancak pencere ilk açılınca okunur. */
export default function OwnBoardVoiceNote({ open, onClose }) {
  const board = useTodoBoard()
  return <VoiceNoteDialog open={open} board={board} onClose={onClose} />
}
