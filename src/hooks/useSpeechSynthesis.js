import { useCallback, useEffect, useRef, useState } from "react"


function getSynth() {
  if (typeof window === "undefined") return null
  return window.speechSynthesis || null
}

export function useSpeechSynthesis({ localOnly = false } = {}) {
  const [isSupported] = useState(() => !!getSynth())
  const [isSpeaking, setIsSpeaking] = useState(false)
  const [voices, setVoices] = useState(() => getSynth()?.getVoices() ?? [])
  const utteranceRef = useRef(null)

  useEffect(() => {
    const synth = getSynth()
    if (!synth) return
    const onChange = () => setVoices(synth.getVoices())
    synth.addEventListener("voiceschanged", onChange)
    const initial = synth.getVoices()
    if (initial.length > 0) {
      setVoices(initial)
    }
    return () => synth.removeEventListener("voiceschanged", onChange)
  }, [])

  const pickVoice = useCallback(
    (lang) => {
      if (!lang || voices.length === 0) return null
      const prefix = lang.split("-")[0]
      let best = null
      let bestScore = -1
      for (const v of voices) {
        if (localOnly && v.localService === false) continue
        const vLang = v.lang || ""
        let score
        if (vLang === lang) score = 100
        else if (vLang.startsWith(prefix)) score = 50
        else continue
        const name = (v.name || "").toLowerCase()
        if (
          /(filiz|yelda|ayşe|ayse|emel|aslı|asli|zeynep|tülay|tulay|zira|aria|samantha|jenny|susan|kate|emma|natural|neural|female|kadın|woman)/i.test(
            name,
          )
        ) {
          score += 30
        }
        if (!localOnly && v.localService === false) score += 15
        if (name.includes("google")) score += 5
        if (score > bestScore) {
          bestScore = score
          best = v
        }
      }
      return best
    },
    [voices, localOnly],
  )

  const speak = useCallback(
    (text, opts = {}) => {
      const synth = getSynth()
      if (!synth || !text) return
      try {
        synth.cancel()
      } catch {
      }
      const u = new SpeechSynthesisUtterance(text)
      if (opts.lang) u.lang = opts.lang
      if (typeof opts.rate === "number") u.rate = opts.rate
      if (typeof opts.pitch === "number") u.pitch = opts.pitch
      if (typeof opts.volume === "number") u.volume = opts.volume
      const voice = pickVoice(opts.lang)
      if (voice) u.voice = voice
      else if (localOnly) return

      u.onstart = () => setIsSpeaking(true)
      u.onend = () => {
        setIsSpeaking(false)
        opts.onEnd?.()
      }
      u.onerror = () => {
        setIsSpeaking(false)
      }

      utteranceRef.current = u
      try {
        synth.speak(u)
      } catch {
        setIsSpeaking(false)
      }
    },
    [pickVoice, localOnly],
  )

  const hasVoice = useCallback((lang) => Boolean(pickVoice(lang)), [pickVoice])

  const cancel = useCallback(() => {
    const synth = getSynth()
    if (!synth) return
    try {
      synth.cancel()
    } catch {
    }
    setIsSpeaking(false)
  }, [])

  useEffect(() => {
    return () => {
      const synth = getSynth()
      if (!synth) return
      try {
        synth.cancel()
      } catch {
      }
    }
  }, [])

  return { isSupported, isSpeaking, speak, cancel, hasVoice }
}
