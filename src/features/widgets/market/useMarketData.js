import { useCallback, useEffect, useState } from "react"
import { fetchMarket, peekMarket } from "@/features/widgets/lib/market"
import { isAsleep, onWake } from "@/lib/sleepMode"

const TICK_MS = 60_000
const HEAL_MS = [4_000, 10_000, 20_000]
const settled = (data) => Boolean(data) && !data.stale && data.source !== "ecb"

export function useMarketData() {
  const [state, setState] = useState(() => {
    const data = peekMarket()
    return data
      ? { status: "ready", data, refreshing: true }
      : { status: "loading", data: null, refreshing: false }
  })

  const apply = useCallback(
    (data) =>
      setState((s) =>
        s.data === data && !s.refreshing
          ? s
          : { status: data ? "ready" : "error", data, refreshing: false },
      ),
    [],
  )

  useEffect(() => {
    let heal = 0
    let timer = null
    let gone = false
    const land = (data) => {
      if (gone) return
      apply(data)
      clearTimeout(timer)
      if (settled(data)) heal = 0
      else if (heal < HEAL_MS.length) {
        timer = setTimeout(
          () => !isAsleep() && fetchMarket({ force: true }).then(land),
          HEAL_MS[heal++],
        )
      }
    }
    const tick = () => !isAsleep() && fetchMarket().then(land)
    fetchMarket().then(land)
    const id = setInterval(tick, TICK_MS)
    const offWake = onWake(tick)
    return () => {
      gone = true
      clearInterval(id)
      clearTimeout(timer)
      offWake()
    }
  }, [apply])

  const refresh = useCallback(() => {
    setState((s) => ({ ...s, refreshing: true }))
    fetchMarket({ force: true }).then(apply)
  }, [apply])

  return { ...state, refresh }
}
