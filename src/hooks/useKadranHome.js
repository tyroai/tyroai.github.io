import { useSyncExternalStore } from "react"
import { useLocation } from "react-router-dom"
import { readPageLayout, subscribePageLayout } from "@/lib/pageLayout"

const readHome = () => readPageLayout("home")

/**
 * Anasayfa şu an Kadran düzeninde mi açık: kabuğun parçaları (sağ kenar çentiği) Kadran'ın beyaz
 * camına bu sayfada geçer, öteki sayfalarda kendi tasarımında kalır.
 */
export function useKadranHome() {
  const { pathname } = useLocation()
  const layout = useSyncExternalStore(subscribePageLayout, readHome, () => "kadran")
  return layout === "kadran" && (pathname === "/" || pathname.startsWith("/myspace"))
}
