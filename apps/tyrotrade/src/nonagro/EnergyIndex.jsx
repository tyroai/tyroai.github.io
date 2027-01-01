import { Navigate } from "react-router-dom"
import { useAccess } from "@/hooks/useAccess"
import { energyHomeFor } from "@/lib/landing"

export function EnergyIndex() {
  return <Navigate to={energyHomeFor(useAccess())} replace />
}
