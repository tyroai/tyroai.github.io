import { useRef } from "react"
import { useAskBox } from "../hooks/useAskBox"
import { useDockDictation } from "../hooks/useDockDictation"
import { runBoardCommand } from "../shelf/commandBus"

export function useKadranAsk(env) {
  const box = useAskBox({
    briefCta: env.briefCta,
    onNewChat: env.onNewChat,
    onCommand: runBoardCommand,
  })
  const voice = useDockDictation({ text: box.prompt, setText: box.setPrompt })
  const input = useRef(null)
  const focus = () => input.current?.focus()
  const talk = () => {
    focus()
    if (voice.usable && !voice.listening) voice.toggle()
  }
  return { ...box, voice, input, focus, talk }
}
