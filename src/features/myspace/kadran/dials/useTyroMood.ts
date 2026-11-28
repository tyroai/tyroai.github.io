/**
 * Tyro'nun zamanlı hâlleri: kısa anlar (selam, sevinç, dinleme), hareketsizlikte uyku, boştayken
 * ifade döngüsü ve balonun dönüşü. Zamanlayıcılar seyrek ve tek seferlik (kare döngüsü yok); her
 * biri kendi etkisinde temizlenir.
 */
import { useCallback, useEffect, useRef, useState } from "react"
import { greetKey, idleDelay } from "./tyroMood"

/** Hareketsizlikten sonra uyku (ms); ilk dokunuşta selamla uyanır. */
export const SLEEP_MS = 300_000
/** Dışarıdan gelen anın süresi (iş bitti: "Harika, hallettim."). */
export const MOMENT_MS = 2200
const ACTIVITY = ["pointermove", "pointerdown", "keydown", "wheel"] as const

export interface TimedMoment {
  state: string
  say?: string
  /** Sözlük anahtarı (metin çizimde çözülür: dil değişince de doğru). */
  sayKey?: string
  expression?: string
  /** Süre (ms); yoksa bırakılana dek kalır (basılı tutma). */
  ms?: number
}

export interface ExternalMoment {
  state: string
  say?: string
  at: number
}

/** Kısa anlar ve uyku. `external` her yeni `at` ile bir kez oynar. */
export function useTyroMoment(external: ExternalMoment | null | undefined, real: number) {
  const [own, setOwn] = useState<TimedMoment | null>(null)
  const [asleep, setAsleep] = useState(false)
  const [seenAt, setSeenAt] = useState(external?.at)
  const [greet] = useState(() => greetKey(real))
  const last = useRef(0)

  // Yeni dış an: çizim sırasında durum ayarı (React'in "önceki prop" kalıbı) — etkide değil.
  if (external && external.at !== seenAt) {
    setSeenAt(external.at)
    setOwn({ state: external.state, say: external.say, ms: MOMENT_MS })
  }

  const show = useCallback((m: TimedMoment) => setOwn(m), [])
  const clear = useCallback(() => setOwn(null), [])

  useEffect(() => {
    if (!own?.ms) return
    const id = window.setTimeout(() => setOwn(null), own.ms)
    return () => window.clearTimeout(id)
  }, [own])

  // Kadran açılınca selam.
  useEffect(() => {
    const id = window.setTimeout(() => setOwn({ state: "greeting", sayKey: greet, ms: 2200 }), 60)
    return () => window.clearTimeout(id)
  }, [greet])

  // Uyku: son hareketten SLEEP_MS sonra; zamanlayıcı yalnız kalan süre dolunca uyanır.
  useEffect(() => {
    let timer = 0
    let woke = false
    const check = () => {
      const idle = Date.now() - last.current
      if (idle >= SLEEP_MS) setAsleep(true)
      else timer = window.setTimeout(check, SLEEP_MS - idle + 50)
    }
    const onActive = () => {
      last.current = Date.now()
      if (!asleep || woke) return
      woke = true
      setAsleep(false)
      setOwn({ state: "greeting", sayKey: "kadran.tyro.welcomeBack", ms: 1800 })
    }
    if (!asleep) {
      last.current = Date.now()
      timer = window.setTimeout(check, SLEEP_MS)
    }
    for (const ev of ACTIVITY) document.addEventListener(ev, onActive, { passive: true })
    return () => {
      window.clearTimeout(timer)
      for (const ev of ACTIVITY) document.removeEventListener(ev, onActive)
    }
  }, [asleep])

  return { moment: own, asleep, show, clear }
}

/** Boştayken ifade adımı: yalnız `active` iken ilerler (6,5 sn; göz kırpma 1,6 sn). */
export function useIdleStep(active: boolean) {
  const [step, setStep] = useState(0)
  useEffect(() => {
    if (!active) return
    const id = window.setTimeout(() => setStep((s) => s + 1), idleDelay(step))
    return () => window.clearTimeout(id)
  }, [active, step])
  return step
}

/** Balonun dönüşü: 7 sn'de bir sonraki; üstündeyken ya da içinde odak varken bekler. */
export function useRotation(count: number, enabled: boolean) {
  const [idx, setIdx] = useState(0)
  // Bekletme nedenleri ayrı: fareyle üstünde, içinde odak, dokunuşla açık.
  const hold = useRef(new Set<string>())
  useEffect(() => {
    if (!enabled || count < 2) return
    let id = 0
    const next = () => {
      if (hold.current.size) id = window.setTimeout(next, 2000)
      else setIdx((i) => i + 1)
    }
    id = window.setTimeout(next, 7000)
    return () => window.clearTimeout(id)
  }, [enabled, count, idx])
  const step = useCallback(() => setIdx((i) => i + 1), [])
  const pause = useCallback((why: "hover" | "focus" | "open", on: boolean) => {
    if (on) hold.current.add(why)
    else hold.current.delete(why)
  }, [])
  return { idx, step, pause }
}
