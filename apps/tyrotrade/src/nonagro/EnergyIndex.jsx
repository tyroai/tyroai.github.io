import { Navigate } from "react-router-dom"
import { useAccess } from "@/hooks/useAccess"
import { energyHomeFor } from "@/lib/landing"

/** `/energy` (ve eski `/nonagro`) adresi: kişinin bölümde açabildiği ilk sayfaya yönlenir. */
export function EnergyIndex() {
  return <Navigate to={energyHomeFor(useAccess())} replace />
}
