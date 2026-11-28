import { useState } from "react"
import { SHARED_PATHS, appOf } from "@/lib/appScope"

/**
 * Hangi uygulamanın içindeyiz: "trade", "cbot" ya da "nonagro".
 *
 * Adres tek doğruluk kaynağı (`/cbot/*` → CBOT, `/energy/*` → tyroEnergy). Profil · Yenilikler ·
 * Yardım ortak yüzey: orada her uygulama kendi kabuğunda kalır, o yüzden bulunduğumuz uygulama hatırlanır.
 * Bildirimler ve Güvenlik Trade verisi/denetimi olduğundan Trade'e aittir. Aynı kural mod · tema ·
 * dil tercihlerinin hangi uygulamaya yazıldığını da belirler (`lib/appScope`).
 */

export function useActiveApp(pathname) {
  const fromPath = appOf(pathname)
  const [last, setLast] = useState(fromPath)
  const shared = SHARED_PATHS.has(pathname)
  // Render sırasında güncelleme: efekt bir kare eski kabukla çizerdi.
  if (!shared && last !== fromPath) setLast(fromPath)
  return shared ? last : fromPath
}
