import { useEffect } from "react"
import { Navigate } from "react-router-dom"
import { hasLanded, markLanded } from "@/lib/landing"

/**
 * `/dashboard` rotasının kapısı: sayfa yüklendikten sonraki ilk ziyarette kişinin evi başka bir
 * bölümse (`homePathFor`) oraya gönderir; sonraki ziyaretlerde Anasayfa açılır.
 */
export function LandingGate({ home, children }) {
  const go = !hasLanded() && home !== "/dashboard"
  useEffect(() => {
    markLanded()
  }, [])
  return go ? <Navigate to={home} replace /> : children
}
