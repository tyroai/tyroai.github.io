import { useCallback, useEffect, useRef, useState } from "react"


function getEngine() {
  if (typeof window === "undefined") return null
  return window.SpeechRecognition || window.webkitSpeechRecognition || null
}

const KNOWN_ERROR_CODES = new Set([
  "not-allowed",
  "no-speech",
  "audio-capture",
  "network",
  "aborted",
  "language-not-supported",
])

export function useSpeechRecognition(options) {
  const [isSupported] = useState(() => !!getEngine())
  const [isListening, setIsListening] = useState(false)
  const [interim, setInterim] = useState("")

  const recognitionRef = useRef(null)
  const startingRef = useRef(false)
  const wantListeningRef = useRef(false)
  const committedRef = useRef(false)

  const callbacksRef = useRef(options)
  useEffect(() => {
    callbacksRef.current = options
  })

  const buildRecognition = useCallback(() => {
    const Engine = getEngine()
    if (!Engine) return null
    const r = new Engine()
    const o = callbacksRef.current || {}
    r.lang = o.lang || "tr-TR"
    r.continuous = o.continuous ?? true
    r.interimResults = o.interimResults ?? true
    r.maxAlternatives = 1

    r.onstart = () => {
      startingRef.current = false
      setIsListening(true)
      callbacksRef.current?.onStart?.()
    }

    r.onresult = (event) => {
      let interimText = ""
      let newFinal = ""
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const result = event.results[i]
        const text = result[0]?.transcript ?? ""
        if (result.isFinal) {
          newFinal += text
        } else {
          interimText += text
        }
      }
      const trimmedFinal = newFinal.trim()
      if (trimmedFinal) {
        committedRef.current = true
        callbacksRef.current?.onResult?.({
          interim: "",
          final: trimmedFinal,
          isFinal: true,
        })
      }
      setInterim(interimText)
      if (interimText) {
        callbacksRef.current?.onResult?.({
          interim: interimText,
          final: "",
          isFinal: false,
        })
      }
    }

    r.onerror = (event) => {
      const raw = event?.error || "unknown"
      const code = KNOWN_ERROR_CODES.has(raw) ? raw : "unknown"
      startingRef.current = false
      wantListeningRef.current = false
      setIsListening(false)
      setInterim("")
      if (code === "aborted") return
      if (code === "no-speech" && committedRef.current) return
      callbacksRef.current?.onError?.(code)
    }

    r.onend = () => {
      startingRef.current = false
      wantListeningRef.current = false
      setIsListening(false)
      setInterim("")
      callbacksRef.current?.onEnd?.()
    }

    return r
  }, [])

  const start = useCallback(() => {
    if (!isSupported) {
      callbacksRef.current?.onError?.("not-supported")
      return
    }
    if (isListening || startingRef.current) return

    const r = buildRecognition()
    if (!r) return

    recognitionRef.current = r
    committedRef.current = false
    startingRef.current = true
    wantListeningRef.current = true

    const o = callbacksRef.current || {}
    if (o.lang) r.lang = o.lang

    try {
      r.start()
    } catch (e) {
      startingRef.current = false
      wantListeningRef.current = false
      if (e?.name !== "InvalidStateError") {
        callbacksRef.current?.onError?.("unknown")
      }
    }
  }, [isSupported, isListening, buildRecognition])

  const stop = useCallback(() => {
    const r = recognitionRef.current
    if (!r) return
    wantListeningRef.current = false
    try {
      r.stop()
    } catch {
    }
  }, [])

  const abort = useCallback(() => {
    const r = recognitionRef.current
    if (!r) return
    wantListeningRef.current = false
    try {
      r.abort()
    } catch {
    }
  }, [])

  useEffect(() => {
    return () => {
      const r = recognitionRef.current
      if (!r) return
      try {
        r.onstart = null
        r.onresult = null
        r.onerror = null
        r.onend = null
        r.abort()
      } catch {
      }
      recognitionRef.current = null
      wantListeningRef.current = false
      startingRef.current = false
    }
  }, [])

  return { isSupported, isListening, interim, start, stop, abort }
}
