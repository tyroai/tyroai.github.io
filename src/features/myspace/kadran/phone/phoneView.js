import { createContext, useContext } from "react"

/**
 * Telefonda Kadran tek görünüm gösterir (kaos yok): Kadran · Özet · Akış · Kartlar. Görünüm
 * sayfanın (`KadranHome`) durumunda; kart (`KadranCard`) ve alttaki gezinme çubuğu okur.
 * Telefon dışında bağlam yok (`null`): kart her şeyi birlikte çizer.
 */
export const PHONE_VIEWS = ["kadran", "ozet", "akis", "kartlar"]

export const KadranPhoneContext = createContext(null)

export const useKadranPhone = () => useContext(KadranPhoneContext)
