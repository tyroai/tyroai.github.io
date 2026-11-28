import { lazy, Suspense } from "react"
import { liveReady } from "./liveIntent"

// Panelin kodu ilk açılış isteğinde iner (Denetim Merkezi'nin kutucuğu: `requestLive`).
const LiveTranslateCenter = lazy(() => liveReady.then(() => import("./LiveTranslateCenter")))

/**
 * CANLI ÇEVİRİ — header'da görünmez yuva: Denetim Merkezi'nin "Canlı çeviri" kutucuğu açar.
 * Motor bir kez kurulunca sayfa değişse de yaşar (dinleme sürer). Açılış paketine yalnız bu yuva
 * ve niyet modülü girer.
 */
export function LiveTranslateGate() {
  return (
    <Suspense fallback={null}>
      <LiveTranslateCenter />
    </Suspense>
  )
}
