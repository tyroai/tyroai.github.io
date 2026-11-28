// Demo: tyro markasının küresi (ortak marka paketi).
import { TyroOrbMark } from "@/tyro-brand/TyroBrand.jsx"

/** Kurumsal işaret: obsidyen küre. */
export function TyroLogo({ size = 36, className }) {
  return <TyroOrbMark size={size} className={className} />
}

export default TyroLogo
