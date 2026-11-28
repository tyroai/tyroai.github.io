import { useState } from "react"
import { useCbotData } from "@/cbot/data/useCbotData"
import { ageInDays } from "./cropData"

/** Crop Progress dosyası + manifestten alınma zamanı. Manifest okunamazsa yalnız o satır düşer. */
export function useCropData() {
  const main = useCbotData("crop-progress")
  const manifest = useCbotData("manifest")
  return {
    status: main.status,
    data: main.data,
    fetchedAt: manifest.data?.sources?.cropProgress?.fetchedAt ?? null,
  }
}

/** Verinin yaşı (gün). `new Date()` render'da çağrılmaz: ilk kare başına bir kez okunur. */
export function useDataAge(period) {
  const [now] = useState(() => new Date())
  return ageInDays(period, now)
}
