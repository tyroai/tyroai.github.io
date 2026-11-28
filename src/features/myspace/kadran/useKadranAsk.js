import { useRef } from "react"
import { useAskBox } from "../hooks/useAskBox"
import { useDockDictation } from "../hooks/useDockDictation"
import { runBoardCommand } from "../shelf/commandBus"

/**
 * Kadran'ın soru çubuğunun durumu — Anasayfa'nın sohbet çubuğuyla aynı motor (`useAskBox`): soru
 * doğru asistana park edilir ve sohbet paneli açılır (sayfa yerinde kalır); cümle bir pano
 * komutuysa ("piyasayı göster") pano değişir. Sesli yazdırma (`useDockDictation`) Tyro'ya basılı
 * tutunca da başlar. Kartta tutulur: Tyro'nun küresi ve çubuk aynı durumu paylaşır.
 */
export function useKadranAsk(env) {
  const box = useAskBox({
    briefCta: env.briefCta,
    onNewChat: env.onNewChat,
    onCommand: runBoardCommand,
  })
  const voice = useDockDictation({ text: box.prompt, setText: box.setPrompt })
  const input = useRef(null)
  const focus = () => input.current?.focus()
  // Basılı tutup bırakınca: çubuğa odak ve dikte (destek yoksa yalnız odak).
  const talk = () => {
    focus()
    if (voice.usable && !voice.listening) voice.toggle()
  }
  return { ...box, voice, input, focus, talk }
}
