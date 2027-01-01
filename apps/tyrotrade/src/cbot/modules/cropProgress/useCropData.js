import { useState } from "react"
import { useCbotData } from "@/cbot/data/useCbotData"
import { ageInDays } from "./cropData"

export function useCropData() {
  const main = useCbotData("crop-progress")
  const manifest = useCbotData("manifest")
  return {
    status: main.status,
    data: main.data,
    fetchedAt: manifest.data?.sources?.cropProgress?.fetchedAt ?? null,
  }
}

export function useDataAge(period) {
  const [now] = useState(() => new Date())
  return ageInDays(period, now)
}
