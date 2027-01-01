import { useEffect, useRef } from "react"
import { useIsBrave } from "@/hooks/useIsBrave"
import { useLocale } from "@/hooks/useLocale"
import { useSpeechRecognition } from "@/hooks/useSpeechRecognition"
import { DICTATION_ERRORS } from "@/lib/dictationErrors"
import { notify } from "@/lib/notify"

export function useNarrateDictation({ text, setText }) {
  const { t } = useLocale()
  const textRef = useRef(text)
  useEffect(() => {
    textRef.current = text
  }, [text])
  const isBrave = useIsBrave()
  const speech = useSpeechRecognition({
    lang: "tr-TR",
    continuous: true,
    interimResults: true,
    onResult: ({ final, isFinal }) => {
      if (!isFinal || !final?.trim()) return
      const prev = textRef.current ?? ""
      const sep = prev === "" || /\s$/.test(prev) ? "" : " "
      setText(prev + sep + final.trim())
    },
    onError: (code) => {
      if (code === "aborted") return
      const key = DICTATION_ERRORS[code] ?? "chat.mic.error.unknown"
      if (code === "no-speech") notify.info(t(key))
      else notify.error(t(key))
    },
  })
  return {
    usable: speech.isSupported && !isBrave,
    listening: speech.isListening,
    toggle: () => (speech.isListening ? speech.stop() : speech.start()),
    stop: speech.stop,
  }
}
