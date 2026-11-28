import { useCallback, useEffect, useRef, useState } from "react"
import {
  readResults,
  speechErrorKind,
  speechLang,
  speechRecognitionCtor,
} from "@/components/layout/live-translate/liveSpeech"

// Yeniden başlatmanın beklemesi: ilk kesintide hemen, art arda sessizlikte artarak.
const RETRY_MS = [200, 800, 1600, 3000]
// Bu kadar art arda boş oturumdan sonra (kimse konuşmuyor) kayıt kendiliğinden durur.
const MAX_SILENT = 6

/**
 * Uzun sesli not kaydı (dikteden farkı: tarayıcı tanımayı sessizlikte ya da ~1 dakikada bitirir;
 * kişi Durdur'a basana kadar HER SEFERİNDE yeni tanıyıcıyla sürer — canlı çevirinin yolu,
 * `live-translate/useLiveCaptions`). Kesinleşen her parça `onFinal`e gider (yazıyı çağıran tutar),
 * süren söz `interim`. `pulse` her sonuçta artar: dalga göstergesi konuşmayı izler, mikrofona
 * ikinci kez bağlanılmaz (telefonda iki dinleyici tanımayı keser). İzin ve mikrofon yokluğu
 * kalıcı hatadır (`error`), sessizlik değil.
 */
export function useVoiceCapture({ lang, onFinal }) {
  const [listening, setListening] = useState(false)
  const [interim, setInterim] = useState("")
  const [error, setError] = useState(null)
  const [pulse, setPulse] = useState(0)
  const want = useRef(false)
  const rec = useRef(null)
  const silent = useRef(0)
  const retry = useRef(0)
  const finalRef = useRef(onFinal)
  const beginRef = useRef(() => {})
  useEffect(() => {
    finalRef.current = onFinal
  }, [onFinal])

  const supported = Boolean(speechRecognitionCtor())

  const begin = useCallback(() => {
    const Ctor = speechRecognitionCtor()
    if (!Ctor || !want.current) return
    clearTimeout(retry.current)
    const r = new Ctor()
    r.lang = speechLang(lang)
    r.continuous = true
    r.interimResults = true
    r.maxAlternatives = 1
    let heard = false
    r.onresult = (e) => {
      heard = true
      silent.current = 0
      const { finals, interim: now } = readResults(e)
      for (const f of finals) finalRef.current?.(f)
      setInterim(now)
      setPulse((p) => p + 1)
    }
    r.onerror = (e) => {
      const kind = speechErrorKind(e.error)
      if (kind === "mic" || kind === "noMic" || kind === "lang") {
        want.current = false
        setError(kind)
      }
    }
    r.onend = () => {
      if (rec.current === r) rec.current = null
      setInterim("")
      if (!heard) silent.current += 1
      if (!want.current || silent.current >= MAX_SILENT) {
        want.current = false
        setListening(false)
        return
      }
      // Arka plandaki sekmede yeniden başlatma reddedilir: sekmeye dönünce sürer.
      if (document.visibilityState === "hidden") return
      const wait = RETRY_MS[Math.min(silent.current, RETRY_MS.length - 1)]
      retry.current = setTimeout(() => beginRef.current(), wait)
    }
    rec.current = r
    try {
      r.start()
      setListening(true)
    } catch {
      rec.current = null
      retry.current = setTimeout(() => beginRef.current(), RETRY_MS[1])
    }
  }, [lang])
  useEffect(() => {
    beginRef.current = begin
  }, [begin])

  useEffect(() => {
    const onVisible = () => {
      if (document.visibilityState === "visible" && want.current && !rec.current) beginRef.current()
    }
    document.addEventListener("visibilitychange", onVisible)
    return () => document.removeEventListener("visibilitychange", onVisible)
  }, [])

  const start = useCallback(() => {
    if (!speechRecognitionCtor()) return
    setError(null)
    silent.current = 0
    want.current = true
    begin()
  }, [begin])

  const stop = useCallback(() => {
    want.current = false
    clearTimeout(retry.current)
    const r = rec.current
    try {
      // Nazik durdurma: son söz kesinleşip `onFinal`e düşer.
      r?.stop()
    } catch {
      // Zaten bitmiş.
    }
    if (!r) setListening(false)
  }, [])

  // Kapanınca (pencere gitti) dinleme biter, olay işleyicileri boşa düşmez.
  useEffect(
    () => () => {
      want.current = false
      clearTimeout(retry.current)
      const r = rec.current
      if (!r) return
      r.onresult = r.onerror = r.onend = null
      try {
        r.abort()
      } catch {
        // yok say
      }
    },
    [],
  )

  return { supported, listening, interim, error, pulse, start, stop }
}
