import { useSyncExternalStore } from "react"
import { useLocation } from "react-router-dom"
import { readPageLayout, subscribePageLayout } from "@/lib/pageLayout"

const readHome = () => readPageLayout("home")

export function useKadranHome() {
  const { pathname } = useLocation()
  const layout = useSyncExternalStore(subscribePageLayout, readHome, () => "kadran")
  return layout === "kadran" && (pathname === "/" || pathname.startsWith("/myspace"))
}
