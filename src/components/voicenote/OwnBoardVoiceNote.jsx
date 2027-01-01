import { useTodoBoard } from "@/hooks/useTodoBoard"
import { VoiceNoteDialog } from "./VoiceNoteDialog"

export default function OwnBoardVoiceNote({ open, onClose }) {
  const board = useTodoBoard()
  return <VoiceNoteDialog open={open} board={board} onClose={onClose} />
}
