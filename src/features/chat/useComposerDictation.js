import { useEffect, useRef, useState } from "react"
import { useMicrophone } from "voice-glow"
import { useVoiceBeamColors } from "@/features/chat/hooks/useVoiceBeam"
import { useIsBrave } from "@/hooks/useIsBrave"
import { useSpeechRecognition } from "@/hooks/useSpeechRecognition"
import { bcp47 } from "@/lib/intl-cache"
import { notify } from "@/lib/notify"

export function useComposerDictation({ t, locale, value, onChange, taRef, disabled, onMicToggle }) {
  const valueRef = useRef(value)
  useEffect(() => {
    valueRef.current = value
  }, [value])

  const unsupportedToastShownRef = useRef(false)
  const isBrave = useIsBrave()
  const beamMic = useMicrophone()
  const [voiceTurn, setVoiceTurn] = useState(false)
  const beamColors = useVoiceBeamColors()

  const speech = useSpeechRecognition({
    lang: bcp47(locale),
    continuous: true,
    interimResults: true,
    onResult: ({ final, isFinal }) => {
      if (!isFinal || !final) return
      const prev = valueRef.current ?? ""
      const sep = prev.length === 0 || /\s$/.test(prev) ? "" : " "
      const next = prev + sep + final
      onChange?.(next)
      if (typeof window !== "undefined" && window.matchMedia?.("(pointer: fine)").matches) {
        requestAnimationFrame(() => {
          const ta = taRef.current
          if (!ta) return
          ta.focus()
          ta.setSelectionRange(next.length, next.length)
        })
      }
    },
    onError: (code) => {
      if (code === "aborted") return
      const keyMap = {
        "not-allowed": "chat.mic.error.permission",
        "no-speech": "chat.mic.error.noSpeech",
        "audio-capture": "chat.mic.error.noMic",
        network: "chat.mic.error.network",
        "language-not-supported": "chat.mic.error.lang",
        "not-supported": "chat.mic.error.unsupported",
      }
      const key = keyMap[code] || "chat.mic.error.unknown"
      if (code === "no-speech") notify.info(t(key))
      else notify.error(t(key))
    },
  })

  const micUsable = speech.isSupported && !isBrave

  function toggle() {
    if (!micUsable) {
      if (!unsupportedToastShownRef.current) {
        notify.error(t(isBrave ? "chat.mic.error.brave" : "chat.mic.error.unsupported"))
        unsupportedToastShownRef.current = true
      }
      return
    }
    const nextListening = !speech.isListening
    if (nextListening) {
      speech.start()
      setVoiceTurn(true)
      beamMic.start?.()
    } else {
      speech.stop()
      beamMic.stop?.()
    }
    onMicToggle?.(nextListening)
  }

  useEffect(() => {
    if (disabled && speech.isListening) {
      speech.abort()
      beamMic.stop?.()
    }
  }, [disabled, speech, beamMic])

  function endForSend() {
    if (!speech.isListening) setVoiceTurn(false)
    if (speech.isListening) speech.abort()
    beamMic.stop?.()
  }

  return {
    speech,
    micUsable,
    beamColors,
    beamStream: speech.isListening ? beamMic.stream : null,
    beamProcessing: !!disabled && voiceTurn,
    toggle,
    endForSend,
  }
}
