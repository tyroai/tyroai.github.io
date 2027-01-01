import { useCallback, useEffect, useRef, useState } from "react"
import { createWatched } from "@/lib/onDeviceTranslate"
import {
  readResults,
  speechErrorKind,
  speechLang,
  speechRecognitionCtor,
  tailWords,
} from "./liveSpeech"

const INTERIM_EVERY_MS = 600
const KEEP = 200
const RETRY_MS = [250, 1000, 2000, 4000, 8000]
const MAX_NETWORK = 6

let seq = 0

export function useLiveCaptions({ source, target, speak }) {
  const [listening, setListening] = useState(false)
  const [segments, setSegments] = useState([])
  const [interim, setInterim] = useState("")
  const [interimTr, setInterimTr] = useState("")
  const [error, setError] = useState(null)
  const [reconnecting, setReconnecting] = useState(false)
  const [progress, setProgress] = useState(null)
  const [canTranslate, setCanTranslate] = useState(null)
  const rec = useRef(null)
  const want = useRef(false)
  const tries = useRef(0)
  const netFails = useRef(0)
  const local = useRef(true)
  const retry = useRef(0)
  const translator = useRef(null)
  const making = useRef(null)
  const pair = useRef("")
  const queue = useRef(Promise.resolve())
  const timer = useRef(0)
  const latest = useRef("")
  const busy = useRef(false)
  const lastAt = useRef(0)
  const gen = useRef(0)
  const beginRef = useRef(() => {})
  const speakRef = useRef(speak)
  useEffect(() => {
    speakRef.current = speak
  }, [speak])

  const supported = Boolean(speechRecognitionCtor())

  useEffect(() => {
    return () => {
      translator.current?.destroy?.()
      translator.current = null
      making.current = null
      pair.current = ""
    }
  }, [source, target])

  const getTranslator = useCallback(async () => {
    if (source === target) return null
    const key = `${source}>${target}`
    if (translator.current && pair.current === key) return translator.current
    if (making.current && pair.current === key) return making.current
    if (!("Translator" in globalThis)) {
      setCanTranslate(false)
      return null
    }
    pair.current = key
    const opts = { sourceLanguage: source, targetLanguage: target }
    making.current = (async () => {
      const answer = await globalThis.Translator.availability(opts).catch(() => "unavailable")
      if (answer === "unavailable") {
        setCanTranslate(false)
        return null
      }
      const t = await createWatched(globalThis.Translator, opts, (p) =>
        setProgress(p >= 1 ? null : p),
      ).catch(() => null)
      setProgress(null)
      setCanTranslate(Boolean(t))
      if (pair.current === key) translator.current = t
      making.current = null
      return t
    })()
    return making.current
  }, [source, target])

  const translate = useCallback(
    (text) => {
      const job = queue.current.then(async () => {
        let t = await getTranslator()
        if (!t) return null
        try {
          return await t.translate(text)
        } catch {
          translator.current?.destroy?.()
          translator.current = null
          t = await getTranslator()
          return t ? t.translate(text).catch(() => null) : null
        }
      })
      queue.current = job.catch(() => null)
      return job
    },
    [getTranslator],
  )

  const say = useCallback(
    (text) => {
      if (!speakRef.current || !text || !("speechSynthesis" in window)) return
      const u = new SpeechSynthesisUtterance(text)
      u.lang = speechLang(target)
      window.speechSynthesis.speak(u)
    },
    [target],
  )

  const addFinal = useCallback(
    async (text) => {
      const id = ++seq
      setSegments((list) => [...list, { id, text, tr: null }].slice(-KEEP))
      const tr = await translate(text).catch(() => null)
      if (!tr) return
      setSegments((list) => list.map((s) => (s.id === id ? { ...s, tr } : s)))
      say(tr)
    },
    [translate, say],
  )

  const pumpRef = useRef(null)
  const scheduleInterim = useCallback(() => {
    if (timer.current || busy.current) return
    const wait = Math.max(0, INTERIM_EVERY_MS - (performance.now() - lastAt.current))
    timer.current = setTimeout(async () => {
      timer.current = 0
      const t = translator.current
      const text = latest.current
      if (!t || !text) return
      busy.current = true
      lastAt.current = performance.now()
      const g = gen.current
      const tr = await t.translate(text).catch(() => "")
      busy.current = false
      if (g === gen.current && latest.current) setInterimTr(tr)
      if (latest.current && latest.current !== text) pumpRef.current?.()
    }, wait)
  }, [])
  useEffect(() => {
    pumpRef.current = scheduleInterim
  }, [scheduleInterim])

  const begin = useCallback(async () => {
    const Ctor = speechRecognitionCtor()
    if (!Ctor || !want.current) return
    clearTimeout(retry.current)
    const r = new Ctor()
    r.lang = speechLang(source)
    r.continuous = true
    r.interimResults = true
    r.maxAlternatives = 1
    if (local.current && "processLocally" in r && Ctor.available) {
      const ok = await Ctor.available({ langs: [r.lang], processLocally: true }).catch(() => null)
      if (ok === "available") r.processLocally = true
    }
    if (!want.current) return
    let heard = false
    r.onresult = (e) => {
      heard = true
      tries.current = 0
      netFails.current = 0
      setReconnecting(false)
      setError(null)
      const { finals, interim: raw } = readResults(e)
      for (const f of finals) addFinal(f)
      if (finals.length) {
        gen.current += 1
        setInterimTr("")
      }
      const now = tailWords(raw)
      setInterim(now)
      latest.current = now
      if (!now) {
        clearTimeout(timer.current)
        timer.current = 0
        setInterimTr("")
        return
      }
      scheduleInterim()
    }
    r.onerror = (e) => {
      const code = e.error
      if (r.processLocally) local.current = false
      if (code === "network") {
        netFails.current += 1
        if (netFails.current >= MAX_NETWORK) {
          want.current = false
          setError("network")
        }
        return
      }
      const kind = speechErrorKind(code)
      if (kind === "mic" || kind === "noMic" || kind === "lang") {
        want.current = false
        setError(kind)
      }
    }
    r.onend = () => {
      if (rec.current === r) rec.current = null
      setInterim("")
      setInterimTr("")
      if (!want.current) {
        setListening(false)
        setReconnecting(false)
        return
      }
      if (document.visibilityState === "hidden") return
      if (!heard) tries.current += 1
      if (tries.current > 1) setReconnecting(true)
      const wait = RETRY_MS[Math.min(tries.current, RETRY_MS.length - 1)]
      retry.current = setTimeout(() => beginRef.current(), wait)
    }
    rec.current = r
    try {
      r.start()
      setListening(true)
    } catch {
      rec.current = null
      tries.current += 1
      retry.current = setTimeout(
        () => beginRef.current(),
        RETRY_MS[Math.min(tries.current, RETRY_MS.length - 1)],
      )
    }
  }, [source, addFinal, scheduleInterim])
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
    setReconnecting(false)
    tries.current = 0
    netFails.current = 0
    local.current = true
    want.current = true
    getTranslator()
    begin()
  }, [getTranslator, begin])

  const stop = useCallback(() => {
    want.current = false
    clearTimeout(retry.current)
    clearTimeout(timer.current)
    timer.current = 0
    latest.current = ""
    const r = rec.current
    rec.current = null
    try {
      r?.stop()
    } catch {
    }
    setListening(false)
    setReconnecting(false)
    window.speechSynthesis?.cancel()
  }, [])

  useEffect(() => stop, [source, target, stop])

  const clear = useCallback(() => {
    setSegments([])
    setInterim("")
    setInterimTr("")
  }, [])

  return {
    supported,
    listening,
    reconnecting,
    segments,
    interim,
    interimTr,
    error,
    progress,
    canTranslate,
    start,
    stop,
    clear,
  }
}
