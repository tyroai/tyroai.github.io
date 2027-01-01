import { useEffect } from "react"
import { Navigate } from "react-router-dom"
import { hasLanded, markLanded } from "@/lib/landing"

export function LandingGate({ home, children }) {
  const go = !hasLanded() && home !== "/dashboard"
  useEffect(() => {
    markLanded()
  }, [])
  return go ? <Navigate to={home} replace /> : children
}
