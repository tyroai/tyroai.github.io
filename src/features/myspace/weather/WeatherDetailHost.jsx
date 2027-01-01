import { lazy, Suspense, useEffect, useRef, useState } from "react"
import { useWeather } from "@/hooks/useWeather"
import { onWeatherDetail } from "@/lib/weatherDetailBus"

const WeatherDialog = lazy(() =>
  import("./WeatherDialog").then((m) => ({ default: m.WeatherDialog })),
)

export function WeatherDetailHost() {
  const [open, setOpen] = useState(false)
  const [used, setUsed] = useState(false)
  const back = useRef(null)
  const w = useWeather()

  useEffect(
    () =>
      onWeatherDetail(() => {
        back.current = document.activeElement
        setUsed(true)
        setOpen(true)
      }),
    [],
  )

  if (!used || w.status !== "ready") return null
  return (
    <Suspense fallback={null}>
      <WeatherDialog open={open} onOpenChange={setOpen} w={w} returnFocusRef={back} />
    </Suspense>
  )
}
