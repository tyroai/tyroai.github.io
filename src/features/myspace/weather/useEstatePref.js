import { useState } from "react"
import { cardSunlit } from "@/lib/weatherSky"

const KEY = "tyro-weather-estate"

function readChoices() {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) ?? "{}")
    return v && typeof v === "object" ? v : {}
  } catch {
    return {}
  }
}

export function fairSky(kind, night) {
  return cardSunlit(kind) && !night
}

export function estateShown(choices, fair) {
  const saved = choices?.[fair ? "fair" : "other"]
  return typeof saved === "boolean" ? saved : true
}

export function useEstatePref(fair) {
  const [choices, setChoices] = useState(readChoices)
  const on = estateShown(choices, fair)
  const toggle = () => {
    const next = { ...choices, [fair ? "fair" : "other"]: !on }
    try {
      localStorage.setItem(KEY, JSON.stringify(next))
    } catch {
    }
    setChoices(next)
  }
  return [on, toggle]
}
