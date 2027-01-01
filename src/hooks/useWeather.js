import { useCallback, useEffect, useState } from "react"
import { useLocale } from "@/hooks/useLocale"
import { WEATHER } from "@/lib/weatherPolicy"
import { worstWeather } from "@/dev/worstCase/home"
import {
  currentPosition,
  fetchForecast,
  geolocationGranted,
  homePlace,
  lookupPlace,
  parseForecast,
} from "@/lib/weather"
import { onSessionClear } from "@/lib/sessionCache"
import { isAsleep, onWake } from "@/lib/sleepMode"

let cache = null
const inflight = new Map()
let failed = null
let preferPrecise = false
let generation = 0
const FAIL_MS = 5000
const clock = () => performance.now()

export function clearWeatherCache() {
  cache = null
  inflight.clear()
  failed = null
  preferPrecise = false
  generation += 1
}
onSessionClear(clearWeatherCache)

async function resolvePlace(locale, precise) {
  if (precise || preferPrecise || (await geolocationGranted())) {
    try {
      const pos = await currentPosition()
      const forecast = fetchForecast(pos.lat, pos.lon)
      forecast.catch(() => {})
      const place = await lookupPlace({ ...pos, locale }).catch(() => ({ name: "" }))
      return { place: { ...place, lat: pos.lat, lon: pos.lon, approx: false }, forecast }
    } catch (e) {
      if (precise) throw e
    }
  }
  try {
    const place = await lookupPlace({ locale })
    if (Number.isFinite(place.lat) && Number.isFinite(place.lon)) return { place }
  } catch {
  }
  return { place: homePlace(locale) }
}

async function load(locale, precise = false) {
  const { place, forecast: early } = await resolvePlace(locale, precise)
  if (!Number.isFinite(place.lat) || !Number.isFinite(place.lon)) throw new Error("noplace")
  const forecast = parseForecast(await (early ?? fetchForecast(place.lat, place.lon)))
  if (!forecast) throw new Error("noforecast")
  return { at: Date.now(), locale, place, forecast }
}

function start(locale) {
  const running = inflight.get(locale)
  if (running) return running
  const gen = generation
  const promise = load(locale)
    .then((v) => {
      if (gen === generation) {
        cache = v
        failed = null
      }
      return v
    })
    .catch((e) => {
      if (gen === generation) failed = { at: clock(), locale }
      throw e
    })
    .finally(() => {
      if (gen === generation && inflight.get(locale) === promise) inflight.delete(locale)
    })
  inflight.set(locale, promise)
  return promise
}

const recentlyFailed = (locale) => failed?.locale === locale && clock() - failed.at < FAIL_MS

export function prefetchWeather(locale) {
  if (!WEATHER.enabled || fresh(locale) || recentlyFailed(locale)) return
  start(locale).catch(() => {})
}

const HOUR = 60 * 60 * 1000
const fresh = (locale) =>
  cache &&
  cache.locale === locale &&
  Date.now() - cache.at < WEATHER.ttlMs &&
  Date.now() < cache.forecast.current.at.getTime() + HOUR

export function useWeather({ enabled = true } = {}) {
  const on = WEATHER.enabled && enabled
  const { locale } = useLocale()
  const [state, setState] = useState(() =>
    !WEATHER.enabled
      ? { status: "off" }
      : cache?.locale === locale
        ? { status: "ready", ...cache }
        : { status: "loading" },
  )
  const [nonce, setNonce] = useState(0)
  const [locating, setLocating] = useState(false)
  const [notice, setNotice] = useState("")

  useEffect(() => {
    if (!on) return undefined
    let alive = true
    const job = fresh(locale)
      ? Promise.resolve(cache)
      : nonce === 0 && recentlyFailed(locale)
        ? Promise.reject(new Error("recent"))
        : start(locale)
    job.then(
      (v) => {
        if (alive)
          setState((s) => (s.status === "ready" && s.at === v.at ? s : { status: "ready", ...v }))
      },
      () => {
        if (alive) setState((s) => (s.status === "ready" ? s : { status: "error" }))
      },
    )
    return () => {
      alive = false
    }
  }, [locale, nonce, on])

  const currentAt = state.status === "ready" ? state.forecast.current.at.getTime() : 0
  useEffect(() => {
    if (!on || !currentAt) return undefined
    const id = setTimeout(
      () => {
        if (!isAsleep() && !fresh(locale)) setNonce((n) => n + 1)
      },
      Math.max(0, currentAt + HOUR - Date.now()) + 15_000,
    )
    return () => clearTimeout(id)
  }, [currentAt, locale, on])

  useEffect(() => {
    if (!on) return undefined
    const onVisible = () => {
      if (document.visibilityState === "visible" && !fresh(locale)) setNonce((n) => n + 1)
    }
    return onWake(onVisible)
  }, [locale, on])

  const retry = useCallback(() => {
    setState({ status: "loading" })
    setNonce((n) => n + 1)
  }, [])

  const locateMe = useCallback(async () => {
    setLocating(true)
    setNotice("")
    const gen = generation
    try {
      const v = await load(locale, true)
      if (gen !== generation) return
      preferPrecise = true
      cache = v
      setState({ status: "ready", ...v })
    } catch (e) {
      if (gen === generation) setNotice(e?.code === "denied" ? "denied" : "unavailable")
    } finally {
      setLocating(false)
    }
  }, [locale])

  const worst = import.meta.env.DEV && on ? worstWeather(state) : null
  if (worst) return { ...worst, locating, notice, locateMe, retry }
  return on
    ? { ...state, locating, notice, locateMe, retry }
    : { status: "off", locating: false, notice: "", locateMe, retry }
}
